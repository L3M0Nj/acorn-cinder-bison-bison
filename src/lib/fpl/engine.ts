export type Pos = 1 | 2 | 3 | 4;

export type FixtureChip = {
  opp: string;
  home: boolean;
  diff: number;
  event: number;
};

export type ScoredPlayer = {
  id: number;
  name: string;
  teamId: number;
  team: string;
  pos: Pos;
  posLabel: string;
  price: number;
  priceTenths: number;
  xp: number;
  form: number;
  ppg: number;
  ownership: number;
  status: string;
  news: string;
  chance: number | null;
  fixtures: FixtureChip[];
};

export type SquadPlan = {
  squad: ScoredPlayer[];
  xi: ScoredPlayer[];
  bench: ScoredPlayer[];
  captainId: number;
  viceId: number;
  formation: string;
  totalXp: number;
  xiXp: number;
  cost: number;
  bank: number;
  gameweek: string;
  horizon: number;
  mode: Mode;
};

export type Mode = "balanced" | "template" | "differential";

type RawElement = {
  id: number;
  web_name: string;
  team: number;
  element_type: number;
  now_cost: number;
  form: string;
  points_per_game: string;
  ep_next: string | null;
  selected_by_percent: string;
  status: string;
  chance_of_playing_next_round: number | null;
  chance_of_playing_this_round: number | null;
  news: string;
  minutes: number;
};

type RawTeam = { id: number; short_name: string; name: string };

type RawFixture = {
  event: number | null;
  finished: boolean;
  team_h: number;
  team_a: number;
  team_h_difficulty: number;
  team_a_difficulty: number;
};

type RawEvent = {
  id: number;
  name: string;
  is_next: boolean;
  is_current: boolean;
  finished: boolean;
};

const POS: Record<number, string> = { 1: "GK", 2: "DEF", 3: "MID", 4: "FWD" };
const EASE: Record<number, number> = { 1: 1.28, 2: 1.14, 3: 1, 4: 0.84, 5: 0.7 };
const NEED: Record<Pos, number> = { 1: 2, 2: 5, 3: 5, 4: 3 };

function num(value: string | number | null | undefined): number {
  const n = typeof value === "number" ? value : Number(value ?? 0);
  return Number.isFinite(n) ? n : 0;
}

function easeOf(diff: number): number {
  return EASE[diff] ?? 1;
}

export function scorePlayers(input: {
  elements: RawElement[];
  teams: RawTeam[];
  fixtures: RawFixture[];
  events: RawEvent[];
  horizon: number;
  mode: Mode;
}): { players: ScoredPlayer[]; gameweek: string } {
  const horizon = Math.min(6, Math.max(1, Math.round(input.horizon)));
  const teams = new Map(input.teams.map((t) => [t.id, t]));
  const upcomingEvents = [
    ...new Set(
      input.fixtures
        .filter((f) => !f.finished && f.event != null)
        .map((f) => f.event as number),
    ),
  ].sort((a, b) => a - b);
  const window = new Set(upcomingEvents.slice(0, horizon));

  const byTeam = new Map<number, FixtureChip[]>();
  for (const fx of input.fixtures) {
    if (fx.event == null || !window.has(fx.event)) continue;
    const home = teams.get(fx.team_h);
    const away = teams.get(fx.team_a);
    if (!home || !away) continue;
    byTeam.set(fx.team_h, [
      ...(byTeam.get(fx.team_h) ?? []),
      { opp: away.short_name, home: true, diff: fx.team_h_difficulty, event: fx.event },
    ]);
    byTeam.set(fx.team_a, [
      ...(byTeam.get(fx.team_a) ?? []),
      { opp: home.short_name, home: false, diff: fx.team_a_difficulty, event: fx.event },
    ]);
  }

  const nextEvent =
    input.events.find((e) => e.is_next) ??
    input.events.find((e) => e.is_current) ??
    input.events.find((e) => !e.finished);
  const gameweek = nextEvent
    ? horizon === 1
      ? nextEvent.name
      : `${nextEvent.name} +${horizon - 1}`
    : `Next ${horizon}`;

  const players: ScoredPlayer[] = input.elements
    .filter((el) => el.element_type >= 1 && el.element_type <= 4 && el.now_cost > 0)
    .map((el) => {
      const team = teams.get(el.team);
      const fixtures = (byTeam.get(el.team) ?? []).sort((a, b) => a.event - b.event);
      const ep = num(el.ep_next);
      const form = num(el.form);
      const ppg = num(el.points_per_game);
      const ownership = num(el.selected_by_percent);
      let availability =
        (el.chance_of_playing_next_round ?? el.chance_of_playing_this_round ?? 100) / 100;
      if (el.status === "u" || el.status === "s") availability = Math.min(availability, 0.04);
      else if (el.status === "i") availability = Math.min(availability, 0.18);
      else if (el.status === "d") availability = Math.min(availability, 0.72);
      if (el.minutes > 0 && el.minutes < 180) availability *= 0.86;

      const grouped = new Map<number, FixtureChip[]>();
      for (const fx of fixtures) grouped.set(fx.event, [...(grouped.get(fx.event) ?? []), fx]);
      const gws = [...grouped.entries()].sort((a, b) => a[0] - b[0]);

      let xp = 0;
      gws.forEach(([, chips], idx) => {
        const avgEase = chips.reduce((s, c) => s + easeOf(c.diff), 0) / chips.length;
        if (idx === 0 && ep > 0) {
          xp += (ep * 0.78 * (avgEase / easeOf(3)) + (form * 0.14 + ppg * 0.08) * chips.length) * availability;
        } else {
          const rate = form * 0.5 + ppg * 0.38 + Math.max(ep, form, 1.5) * 0.08;
          for (const chip of chips) xp += rate * easeOf(chip.diff) * availability;
        }
      });
      if (gws.length === 0) xp = (form * 0.15 + ppg * 0.1) * availability;

      if (input.mode === "template") xp *= 1 + Math.min(ownership, 55) / 220;
      if (input.mode === "differential" && ownership > 12) {
        xp *= 1 - Math.min(ownership - 12, 45) / 120;
      }

      return {
        id: el.id,
        name: el.web_name,
        teamId: el.team,
        team: team?.short_name ?? "???",
        pos: el.element_type as Pos,
        posLabel: POS[el.element_type] ?? "?",
        price: el.now_cost / 10,
        priceTenths: el.now_cost,
        xp: Math.round(xp * 10) / 10,
        form,
        ppg,
        ownership,
        status: el.status,
        news: el.news,
        chance: el.chance_of_playing_next_round,
        fixtures,
      };
    });

  return { players, gameweek };
}

const FORMATIONS: [number, number, number][] = [];
for (let d = 3; d <= 5; d++) {
  for (let m = 2; m <= 5; m++) {
    for (let f = 1; f <= 3; f++) {
      if (d + m + f === 10) FORMATIONS.push([d, m, f]);
    }
  }
}

function clubOk(squad: ScoredPlayer[], extra?: ScoredPlayer): boolean {
  const counts = new Map<number, number>();
  for (const p of squad) counts.set(p.teamId, (counts.get(p.teamId) ?? 0) + 1);
  if (extra) counts.set(extra.teamId, (counts.get(extra.teamId) ?? 0) + 1);
  for (const n of counts.values()) if (n > 3) return false;
  return true;
}

function cheapestByPos(pool: ScoredPlayer[]): Record<Pos, number> {
  const out: Record<Pos, number> = { 1: 40, 2: 40, 3: 45, 4: 45 };
  for (const p of pool) out[p.pos] = Math.min(out[p.pos], p.priceTenths);
  return out;
}

export function buildSquad(players: ScoredPlayer[], budgetTenths = 1000): ScoredPlayer[] {
  const pool = [...players].filter((p) => p.xp > 0.3).sort((a, b) => b.xp - a.xp);
  const floors = cheapestByPos(players);
  const slots: Record<Pos, number> = { ...NEED };
  const squad: ScoredPlayer[] = [];
  let spent = 0;

  const remainingMin = () => {
    let min = 0;
    (Object.keys(slots) as unknown as Pos[]).forEach((pos) => {
      const key = Number(pos) as Pos;
      min += slots[key] * floors[key];
    });
    return min;
  };

  for (const p of pool) {
    if (slots[p.pos] <= 0) continue;
    if (!clubOk(squad, p)) continue;
    slots[p.pos] -= 1;
    const after = remainingMin();
    slots[p.pos] += 1;
    if (spent + p.priceTenths + after > budgetTenths) continue;
    squad.push(p);
    spent += p.priceTenths;
    slots[p.pos] -= 1;
    if (squad.length === 15) break;
  }

  const used = new Set(squad.map((p) => p.id));
  (Object.keys(slots) as unknown as Pos[]).forEach((raw) => {
    const pos = Number(raw) as Pos;
    while (slots[pos] > 0) {
      const candidate = [...players]
        .filter((p) => p.pos === pos && !used.has(p.id) && clubOk(squad, p))
        .sort((a, b) => a.priceTenths - b.priceTenths || b.xp - a.xp)
        .find((p) => spent + p.priceTenths <= budgetTenths);
      if (!candidate) break;
      squad.push(candidate);
      used.add(candidate.id);
      spent += candidate.priceTenths;
      slots[pos] -= 1;
    }
  });

  for (let pass = 0; pass < 60; pass++) {
    let improved = false;
    const currentIds = new Set(squad.map((p) => p.id));
    for (let i = 0; i < squad.length; i++) {
      const current = squad[i];
      if (!current) continue;
      const alternatives = pool
        .filter((p) => p.pos === current.pos && !currentIds.has(p.id) && p.xp > current.xp + 0.15)
        .slice(0, 12);
      for (const alt of alternatives) {
        const next = squad.slice();
        next[i] = alt;
        const cost = next.reduce((s, p) => s + p.priceTenths, 0);
        if (cost > budgetTenths) continue;
        if (!clubOk(next)) continue;
        squad[i] = alt;
        currentIds.delete(current.id);
        currentIds.add(alt.id);
        improved = true;
        break;
      }
    }
    if (!improved) break;
  }

  return squad.sort((a, b) => a.pos - b.pos || b.xp - a.xp);
}

export function pickXi(squad: ScoredPlayer[]): {
  xi: ScoredPlayer[];
  bench: ScoredPlayer[];
  formation: string;
  captainId: number;
  viceId: number;
  xiXp: number;
} {
  const byPos = (pos: Pos) => squad.filter((p) => p.pos === pos).sort((a, b) => b.xp - a.xp);
  let best: { xi: ScoredPlayer[]; formation: string; score: number } | null = null;
  const gks = byPos(1);
  const defs = byPos(2);
  const mids = byPos(3);
  const fwds = byPos(4);
  const gk = gks[0];
  if (!gk) {
    return { xi: [], bench: squad, formation: "—", captainId: 0, viceId: 0, xiXp: 0 };
  }

  for (const [d, m, f] of FORMATIONS) {
    if (defs.length < d || mids.length < m || fwds.length < f) continue;
    const xi = [gk, ...defs.slice(0, d), ...mids.slice(0, m), ...fwds.slice(0, f)];
    const score = xi.reduce((s, p) => s + p.xp, 0);
    if (!best || score > best.score) best = { xi, formation: `${d}-${m}-${f}`, score };
  }

  const xi = best?.xi ?? squad.slice(0, 11);
  const xiIds = new Set(xi.map((p) => p.id));
  const benchPool = squad.filter((p) => !xiIds.has(p.id));
  const benchGk = benchPool.find((p) => p.pos === 1);
  const benchOut = benchPool.filter((p) => p.pos !== 1).sort((a, b) => b.xp - a.xp);
  const bench = [...(benchGk ? [benchGk] : []), ...benchOut];
  const ranked = [...xi].sort((a, b) => b.xp - a.xp);
  const captain = ranked[0];
  const xiXp = xi.reduce((s, p) => s + p.xp, 0) + (captain?.xp ?? 0);

  return {
    xi,
    bench,
    formation: best?.formation ?? "—",
    captainId: captain?.id ?? 0,
    viceId: ranked[1]?.id ?? 0,
    xiXp: Math.round(xiXp * 10) / 10,
  };
}

export function planSquad(
  players: ScoredPlayer[],
  gameweek: string,
  horizon: number,
  mode: Mode,
): SquadPlan {
  const squad = buildSquad(players);
  const picked = pickXi(squad);
  const cost = squad.reduce((s, p) => s + p.priceTenths, 0);
  const totalXp = Math.round(squad.reduce((s, p) => s + p.xp, 0) * 10) / 10;
  return {
    squad,
    ...picked,
    totalXp,
    cost: cost / 10,
    bank: Math.round(1000 - cost) / 10,
    gameweek,
    horizon,
    mode,
  };
}

export function planOwned(
  squad: ScoredPlayer[],
  gameweek: string,
  horizon: number,
  mode: Mode,
  bank: number,
): SquadPlan {
  const picked = pickXi(squad);
  const cost = squad.reduce((s, p) => s + p.priceTenths, 0);
  const totalXp = Math.round(squad.reduce((s, p) => s + p.xp, 0) * 10) / 10;
  return { squad, ...picked, totalXp, cost: cost / 10, bank, gameweek, horizon, mode };
}

export type TransferMove = {
  outName: string;
  outTeam: string;
  inName: string;
  inTeam: string;
  pos: string;
  gain: number;
};

export function suggestTransfers(
  squad: ScoredPlayer[],
  pool: ScoredPlayer[],
  bankTenths: number,
  freeTransfers: number,
): { moves: TransferMove[]; bankLeft: number; gain: number } {
  let current = squad.slice();
  let bank = bankTenths;
  const moves: TransferMove[] = [];
  const limit = Math.min(2, Math.max(0, freeTransfers));

  for (let n = 0; n < limit; n++) {
    let best: { out: ScoredPlayer; inn: ScoredPlayer; gain: number } | null = null;
    const owned = new Set(current.map((p) => p.id));
    for (const out of current) {
      for (const inn of pool) {
        if (inn.pos !== out.pos || owned.has(inn.id)) continue;
        if (inn.priceTenths - out.priceTenths > bank) continue;
        const trial = current.map((p) => (p.id === out.id ? inn : p));
        if (!clubOk(trial)) continue;
        const gain = Math.round((inn.xp - out.xp) * 10) / 10;
        if (gain < 0.4) continue;
        if (!best || gain > best.gain) best = { out, inn, gain };
      }
    }
    if (!best) break;
    current = current.map((p) => (p.id === best.out.id ? best.inn : p));
    bank -= best.inn.priceTenths - best.out.priceTenths;
    moves.push({
      outName: best.out.name,
      outTeam: best.out.team,
      inName: best.inn.name,
      inTeam: best.inn.team,
      pos: best.out.posLabel,
      gain: best.gain,
    });
  }

  const gain = Math.round(moves.reduce((s, m) => s + m.gain, 0) * 10) / 10;
  return { moves, bankLeft: bank / 10, gain };
}
