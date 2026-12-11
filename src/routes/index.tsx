import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { Crown, RefreshCw, Shield, Sparkles, Users } from "lucide-react";
import { recommendSquad, analyzeTeam, type TeamReport } from "@/lib/fpl/recommend";
import type { Mode, ScoredPlayer, SquadPlan } from "@/lib/fpl/engine";

export const Route = createFileRoute("/")({ component: Home });

const HORIZONS = [1, 3, 5] as const;
const MODES: { id: Mode; label: string; hint: string }[] = [
  { id: "balanced", label: "Balanced", hint: "Form, price and fixtures" },
  { id: "template", label: "Template", hint: "Lean into high ownership" },
  { id: "differential", label: "Differential", hint: "Fade the template" },
];

function Home() {
  const [horizon, setHorizon] = useState<(typeof HORIZONS)[number]>(3);
  const [mode, setMode] = useState<Mode>("balanced");
  const [plan, setPlan] = useState<SquadPlan | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const [loading, setLoading] = useState(true);
  const [teamInput, setTeamInput] = useState("");
  const [teamId, setTeamId] = useState<number | null>(null);
  const [freeTransfers, setFreeTransfers] = useState<1 | 2>(1);
  const [report, setReport] = useState<TeamReport | null>(null);
  const [teamError, setTeamError] = useState<string | null>(null);
  const [teamLoading, setTeamLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    recommendSquad({ data: { horizon, mode } })
      .then((next) => {
        if (!cancelled) setPlan(next);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not build a squad.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [horizon, mode, tick]);

  useEffect(() => {
    const saved = window.localStorage.getItem("lineuplab-team-id");
    if (saved && /^\d+$/.test(saved)) {
      setTeamInput(saved);
      setTeamId(Number(saved));
    }
  }, []);

  useEffect(() => {
    if (!teamId) return;
    let cancelled = false;
    setTeamLoading(true);
    setTeamError(null);
    analyzeTeam({ data: { teamId, horizon, mode, transfers: freeTransfers } })
      .then((next) => {
        if (!cancelled) setReport(next);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setReport(null);
          setTeamError(err instanceof Error ? err.message : "Could not analyse that team.");
        }
      })
      .finally(() => {
        if (!cancelled) setTeamLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [teamId, horizon, mode, freeTransfers, tick]);

  function connectTeam() {
    const id = Number(teamInput.trim());
    if (!Number.isInteger(id) || id < 1) {
      setTeamError("Enter the team ID from your FPL URL.");
      return;
    }
    window.localStorage.setItem("lineuplab-team-id", String(id));
    setTeamId(id);
  }

  return (
    <main className="mx-auto min-h-screen max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
      <header className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium tracking-wide text-primary uppercase">Fantasy Premier League</p>
          <h1 className="mt-1 font-display text-4xl font-semibold tracking-tight text-fg sm:text-5xl">
            Lineup Lab
          </h1>
          <p className="mt-2 max-w-xl text-muted">
            A legal £100m squad built from live FPL prices, form and the fixture run ahead. Captain counts double.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {HORIZONS.map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setHorizon(n)}
              className={`min-h-11 rounded-full px-4 text-sm font-semibold ${
                horizon === n
                  ? "bg-primary text-primary-ink"
                  : "bg-surface text-fg ring-1 ring-border"
              }`}
            >
              {n === 1 ? "Next GW" : `${n} GWs`}
            </button>
          ))}
        </div>
      </header>

      <div className="mt-6 grid gap-2 sm:grid-cols-3">
        {MODES.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setMode(item.id)}
            className={`min-h-11 rounded-2xl px-4 py-3 text-left ring-1 ${
              mode === item.id
                ? "bg-surface-2 text-fg ring-primary"
                : "bg-surface text-fg ring-border"
            }`}
          >
            <span className="block text-sm font-semibold">{item.label}</span>
            <span className="block text-sm text-muted">{item.hint}</span>
          </button>
        ))}
      </div>

      <form
        className="mt-6 rounded-2xl bg-surface p-4 ring-1 ring-border"
        onSubmit={(event) => {
          event.preventDefault();
          connectTeam();
        }}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="block flex-1 text-sm font-medium text-fg">
            Your FPL team ID
            <input
              inputMode="numeric"
              value={teamInput}
              onChange={(event) => setTeamInput(event.target.value)}
              placeholder="From the URL: /entry/1234567/"
              className="mt-1 min-h-11 w-full rounded-xl bg-bg px-3 text-fg ring-1 ring-border outline-none"
            />
          </label>
          <div className="flex gap-2">
            {[1, 2].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setFreeTransfers(n as 1 | 2)}
                className={`min-h-11 rounded-full px-4 text-sm font-semibold ${
                  freeTransfers === n ? "bg-accent text-accent-ink" : "bg-bg text-fg ring-1 ring-border"
                }`}
              >
                {n} transfer{n === 2 ? "s" : ""}
              </button>
            ))}
            <button
              type="submit"
              className="min-h-11 rounded-full bg-primary px-4 text-sm font-semibold text-primary-ink"
            >
              {teamLoading ? "Loading" : "Analyse"}
            </button>
          </div>
        </div>
        <p className="mt-2 text-sm text-muted">
          Open your team on the FPL site. The number in the address is your team ID. No password is stored or asked for.
        </p>
        {teamError && <p className="mt-2 text-sm text-danger">{teamError}</p>}
      </form>

      {report && (
        <section className={`mt-6 ${teamLoading ? "opacity-60" : ""}`}>
          <h2 className="font-display text-3xl text-fg">{report.teamName}</h2>
          <p className="mt-1 text-sm text-muted">
            {report.manager}
            {report.rank != null ? ` · rank ${report.rank.toLocaleString()}` : ""}
            {report.points != null ? ` · ${report.points.toLocaleString()} pts` : ""}
            {` · bank £${report.bank.toFixed(1)}m · squad from GW${report.playedEvent}`}
          </p>
          <p className="mt-2 text-sm text-fg">
            {report.currentCaptain && report.suggestedCaptain && report.currentCaptain !== report.suggestedCaptain
              ? `You captained ${report.currentCaptain}. The model prefers ${report.suggestedCaptain} for this window.`
              : report.suggestedCaptain
                ? `Keep the armband on ${report.suggestedCaptain}.`
                : "Suggested XI is the highest-projected legal lineup from players you already own."}
          </p>
          <div className="mt-4">
            <Pitch plan={report.yours} />
          </div>
          <h3 className="mt-6 font-display text-2xl text-fg">Suggested transfers</h3>
          {report.transfers.length === 0 ? (
            <p className="mt-2 text-sm text-muted">
              No move gains enough projected points inside your bank and the three-per-club limit.
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {report.transfers.map((move) => (
                <li key={`${move.outName}-${move.inName}`} className="rounded-2xl bg-surface px-4 py-3 ring-1 ring-border">
                  <p className="font-semibold text-fg">
                    {move.pos} · {move.outName} ({move.outTeam}) → {move.inName} ({move.inTeam})
                  </p>
                  <p className="text-sm text-primary">+{move.gain.toFixed(1)} projected points</p>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-2 text-sm text-muted">
            Combined gain {report.gain.toFixed(1)}. Bank after these moves £{report.bankAfter.toFixed(1)}m. Sell prices use the
            current list price, not your personal purchase price.
          </p>
        </section>
      )}

      {error && (
        <div className="mt-6 flex items-center justify-between gap-4 rounded-2xl bg-surface px-4 py-3 ring-1 ring-danger">
          <p className="text-sm text-fg">{error}</p>
          <button
            type="button"
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-ink"
            onClick={() => setTick((n) => n + 1)}
          >
            <RefreshCw className="size-4" />
            Retry
          </button>
        </div>
      )}

      {loading && !plan && <Skeleton />}

      {plan && (
        <section className={`mt-10 ${loading ? "opacity-60" : ""}`}>
          <h2 className="font-display text-3xl text-fg">Best squad from scratch</h2>
          <div className="grid gap-3 sm:grid-cols-4">
            <Stat icon={<Sparkles className="size-4" />} label="XI over window" value={plan.xiXp.toFixed(1)} />
            <Stat icon={<Users className="size-4" />} label="Squad points" value={plan.totalXp.toFixed(1)} />
            <Stat icon={<Shield className="size-4" />} label="Formation" value={plan.formation} />
            <Stat icon={<Crown className="size-4" />} label="In the bank" value={`£${plan.bank.toFixed(1)}m`} />
          </div>
          <p className="mt-3 text-sm text-muted">
            Window: {plan.gameweek}. Squad value £{plan.cost.toFixed(1)}m. Projection is a model, not a guarantee —
            check flags before the deadline.
          </p>

          <div className="mt-5">
            <Pitch plan={plan} />
          </div>

          <h3 className="mt-8 font-display text-2xl text-fg">Every pick</h3>
          <ul className="mt-3 divide-y divide-border overflow-hidden rounded-2xl bg-surface ring-1 ring-border">
            {plan.squad
              .slice()
              .sort((a, b) => b.xp - a.xp)
              .map((player) => (
                <PlayerRow key={player.id} player={player} plan={plan} />
              ))}
          </ul>
        </section>
      )}
    </main>
  );
}

function Stat({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl bg-surface px-4 py-3 ring-1 ring-border">
      <div className="flex items-center gap-2 text-sm text-muted">
        {icon}
        {label}
      </div>
      <p className="mt-1 font-display text-3xl text-fg">{value}</p>
    </div>
  );
}

function roleOf(player: ScoredPlayer, plan: SquadPlan): string | null {
  if (player.id === plan.captainId) return "C";
  if (player.id === plan.viceId) return "VC";
  if (!plan.xi.some((p) => p.id === player.id)) return "Bench";
  return null;
}

function PlayerChip({ player, plan }: { player: ScoredPlayer; plan: SquadPlan }) {
  const role = roleOf(player, plan);
  const next = player.fixtures[0];
  return (
    <div className="w-20 text-center sm:w-24">
      <div className="relative mx-auto flex h-11 w-16 items-center justify-center rounded-t-lg bg-fg text-primary-ink sm:h-12 sm:w-20">
        <span className="text-xs font-bold tracking-wide">{player.team}</span>
        {role && role !== "Bench" && (
          <span className="absolute -top-2 -right-2 flex size-6 items-center justify-center rounded-full bg-accent text-xs font-bold text-accent-ink">
            {role}
          </span>
        )}
      </div>
      <div className="rounded-b-lg bg-bg px-1 py-1 ring-1 ring-border">
        <p className="truncate text-xs font-semibold text-fg">{player.name}</p>
        <p className="text-xs font-medium text-primary">{player.xp.toFixed(1)}</p>
        <p className="text-xs text-muted">
          £{player.price.toFixed(1)}
          {next ? ` · ${next.opp} ${next.home ? "H" : "A"}` : ""}
        </p>
      </div>
    </div>
  );
}

function Pitch({ plan }: { plan: SquadPlan }) {
  const rows: ScoredPlayer[][] = [];
  const order: Array<ScoredPlayer["pos"]> = [1, 2, 3, 4];
  for (const pos of order) {
    const line = plan.xi.filter((p) => p.pos === pos);
    if (line.length) rows.push(line);
  }
  return (
    <div className="relative overflow-hidden rounded-3xl bg-pitch-deep px-2 py-6 ring-1 ring-border sm:px-6 sm:py-8">
      <div className="pointer-events-none absolute inset-6 rounded-full border border-line/40 sm:inset-10" />
      <div className="pointer-events-none absolute inset-x-6 top-1/2 border-t border-line/40 sm:inset-x-10" />
      <div className="relative flex flex-col gap-5">
        {rows.map((line) => (
          <div key={line[0]?.pos} className="flex flex-wrap items-start justify-center gap-2 sm:gap-4">
            {line.map((player) => (
              <PlayerChip key={player.id} player={player} plan={plan} />
            ))}
          </div>
        ))}
      </div>
      <div className="relative mt-6 border-t border-line/30 pt-4">
        <p className="mb-3 text-center text-xs font-semibold tracking-wide text-line uppercase">Bench</p>
        <div className="flex flex-wrap justify-center gap-2 sm:gap-4">
          {plan.bench.map((player) => (
            <PlayerChip key={player.id} player={player} plan={plan} />
          ))}
        </div>
      </div>
    </div>
  );
}

function PlayerRow({ player, plan }: { player: ScoredPlayer; plan: SquadPlan }) {
  const role = roleOf(player, plan);
  const flagged = player.status !== "a" && player.status !== "";
  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <span className="w-10 shrink-0 text-xs font-bold text-muted">{player.posLabel}</span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-fg">
          {player.name}
          <span className="ml-2 font-medium text-muted">{player.team}</span>
          {role && (
            <span className="ml-2 rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-accent-ink">
              {role}
            </span>
          )}
          {flagged && (
            <span className="ml-2 text-xs font-semibold text-danger">
              {player.chance != null ? `${player.chance}%` : player.status.toUpperCase()}
            </span>
          )}
        </p>
        <p className="truncate text-sm text-muted">
          {player.fixtures.length
            ? player.fixtures
                .slice(0, plan.horizon)
                .map((fx) => `${fx.opp} (${fx.home ? "H" : "A"}) ${fx.diff}`)
                .join(" · ")
            : "No fixture in window"}
          {player.news ? ` — ${player.news}` : ""}
        </p>
      </div>
      <div className="text-right">
        <p className="font-semibold text-primary">{player.xp.toFixed(1)}</p>
        <p className="text-xs text-muted">£{player.price.toFixed(1)}m</p>
      </div>
    </li>
  );
}

function Skeleton() {
  return (
    <div className="mt-6 space-y-3" aria-hidden>
      <div className="grid gap-3 sm:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-20 animate-pulse rounded-2xl bg-surface" />
        ))}
      </div>
      <div className="h-96 animate-pulse rounded-3xl bg-surface" />
    </div>
  );
}
