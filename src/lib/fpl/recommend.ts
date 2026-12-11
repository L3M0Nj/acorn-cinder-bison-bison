import { createServerFn } from "@tanstack/react-start";
import { planOwned, planSquad, scorePlayers, suggestTransfers, type Mode, type SquadPlan, type TransferMove } from "./engine";

type Bootstrap = {
  elements: Parameters<typeof scorePlayers>[0]["elements"];
  teams: Parameters<typeof scorePlayers>[0]["teams"];
  events: Parameters<typeof scorePlayers>[0]["events"];
};

type Fixture = Parameters<typeof scorePlayers>[0]["fixtures"][number];

const TTL = 10 * 60 * 1000;
let cache: { at: number; bootstrap: Bootstrap; fixtures: Fixture[] } | null = null;

async function loadRaw() {
  if (cache && Date.now() - cache.at < TTL) return cache;
  const headers = { "User-Agent": "LineupLab/1.0 (fantasy squad planner)" };
  const [bootRes, fixRes] = await Promise.all([
    fetch("https://fantasy.premierleague.com/api/bootstrap-static/", { headers }),
    fetch("https://fantasy.premierleague.com/api/fixtures/", { headers }),
  ]);
  if (!bootRes.ok || !fixRes.ok) {
    throw new Error("The Premier League feed is unavailable right now. Try again shortly.");
  }
  const bootstrap = (await bootRes.json()) as Bootstrap;
  const fixtures = (await fixRes.json()) as Fixture[];
  cache = { at: Date.now(), bootstrap, fixtures };
  return cache;
}

const MODES = new Set<Mode>(["balanced", "template", "differential"]);

export const recommendSquad = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    const raw = (input ?? {}) as { horizon?: unknown; mode?: unknown };
    const horizon = Number(raw.horizon ?? 3);
    const mode = MODES.has(raw.mode as Mode) ? (raw.mode as Mode) : "balanced";
    if (!Number.isFinite(horizon)) throw new Error("Pick a horizon between 1 and 6 gameweeks.");
    return { horizon: Math.min(6, Math.max(1, Math.round(horizon))), mode };
  })
  .handler(async ({ data }): Promise<SquadPlan> => {
    const { bootstrap, fixtures } = await loadRaw();
    const { players, gameweek } = scorePlayers({
      elements: bootstrap.elements,
      teams: bootstrap.teams,
      events: bootstrap.events,
      fixtures,
      horizon: data.horizon,
      mode: data.mode,
    });
    const plan = planSquad(players, gameweek, data.horizon, data.mode);
    if (plan.squad.length < 15) {
      throw new Error("Could not fill a legal 15-man squad from the current player pool.");
    }
    return plan;
  });

export type TeamReport = {
  teamId: number;
  manager: string;
  teamName: string;
  rank: number | null;
  points: number | null;
  bank: number;
  playedEvent: number;
  currentCaptain: string | null;
  suggestedCaptain: string | null;
  yours: SquadPlan;
  transfers: TransferMove[];
  bankAfter: number;
  gain: number;
};

type EntryPayload = {
  id: number;
  name: string;
  player_first_name: string;
  player_last_name: string;
  summary_overall_points: number;
  summary_overall_rank: number;
  current_event: number | null;
};

type PicksPayload = {
  entry_history?: { bank?: number; overall_rank?: number; total_points?: number };
  picks?: { element: number; is_captain?: boolean; is_vice_captain?: boolean }[];
};

export const analyzeTeam = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    const raw = (input ?? {}) as { teamId?: unknown; horizon?: unknown; mode?: unknown; transfers?: unknown };
    const teamId = Number(raw.teamId);
    if (!Number.isInteger(teamId) || teamId < 1 || teamId > 20_000_000) {
      throw new Error("Enter the team ID from your FPL URL, for example 1234567.");
    }
    const horizon = Number(raw.horizon ?? 3);
    const transfers = Number(raw.transfers ?? 1);
    const mode = MODES.has(raw.mode as Mode) ? (raw.mode as Mode) : "balanced";
    return {
      teamId,
      horizon: Math.min(6, Math.max(1, Math.round(Number.isFinite(horizon) ? horizon : 3))),
      transfers: transfers === 2 ? 2 : 1,
      mode,
    };
  })
  .handler(async ({ data }): Promise<TeamReport> => {
    const headers = { "User-Agent": "LineupLab/1.0 (fantasy squad planner)" };
    const { bootstrap, fixtures } = await loadRaw();
    const entryRes = await fetch(`https://fantasy.premierleague.com/api/entry/${data.teamId}/`, { headers });
    if (entryRes.status === 404) throw new Error("No FPL team found with that ID.");
    if (!entryRes.ok) throw new Error("Could not load that FPL team. Try again shortly.");
    const entry = (await entryRes.json()) as EntryPayload;

    const event = entry.current_event ?? 1;
    let picksRes = await fetch(
      `https://fantasy.premierleague.com/api/entry/${data.teamId}/event/${event}/picks/`,
      { headers },
    );
    let playedEvent = event;
    if (!picksRes.ok && event > 1) {
      playedEvent = event - 1;
      picksRes = await fetch(
        `https://fantasy.premierleague.com/api/entry/${data.teamId}/event/${playedEvent}/picks/`,
        { headers },
      );
    }
    if (!picksRes.ok) throw new Error("That team has no public squad for the latest gameweek yet.");
    const picks = (await picksRes.json()) as PicksPayload;
    const pickList = picks.picks ?? [];
    if (pickList.length < 15) throw new Error("That squad is incomplete, so it cannot be analysed yet.");

    const { players, gameweek } = scorePlayers({
      elements: bootstrap.elements,
      teams: bootstrap.teams,
      events: bootstrap.events,
      fixtures,
      horizon: data.horizon,
      mode: data.mode,
    });
    const byId = new Map(players.map((p) => [p.id, p]));
    const owned = pickList.map((pick) => byId.get(pick.element)).filter((p) => p != null);
    if (owned.length < 15) throw new Error("Some players on that team are missing from the current FPL list.");

    const bankTenths = picks.entry_history?.bank ?? 0;
    const yours = planOwned(owned, gameweek, data.horizon, data.mode, bankTenths / 10);
    const suggested = suggestTransfers(owned, players, bankTenths, data.transfers);
    const captainPick = pickList.find((p) => p.is_captain);
    const currentCaptain = captainPick ? byId.get(captainPick.element)?.name ?? null : null;
    const suggestedCaptain = owned.find((p) => p.id === yours.captainId)?.name ?? null;

    return {
      teamId: entry.id,
      manager: `${entry.player_first_name} ${entry.player_last_name}`.trim(),
      teamName: entry.name,
      rank: picks.entry_history?.overall_rank ?? entry.summary_overall_rank ?? null,
      points: picks.entry_history?.total_points ?? entry.summary_overall_points ?? null,
      bank: bankTenths / 10,
      playedEvent,
      currentCaptain,
      suggestedCaptain,
      yours,
      transfers: suggested.moves,
      bankAfter: suggested.bankLeft,
      gain: suggested.gain,
    };
  });
