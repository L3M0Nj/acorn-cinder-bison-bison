import { n as TSS_SERVER_FUNCTION, t as createServerFn } from "./ssr.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/recommend-BmvureoW.js
var createServerRpc = (serverFnMeta, splitImportFn) => {
	const url = "/_serverFn/" + serverFnMeta.id;
	return Object.assign(splitImportFn, {
		url,
		serverFnMeta,
		[TSS_SERVER_FUNCTION]: true
	});
};
var POS = {
	1: "GK",
	2: "DEF",
	3: "MID",
	4: "FWD"
};
var EASE = {
	1: 1.28,
	2: 1.14,
	3: 1,
	4: .84,
	5: .7
};
var NEED = {
	1: 2,
	2: 5,
	3: 5,
	4: 3
};
function num(value) {
	const n = typeof value === "number" ? value : Number(value ?? 0);
	return Number.isFinite(n) ? n : 0;
}
function easeOf(diff) {
	return EASE[diff] ?? 1;
}
function scorePlayers(input) {
	const horizon = Math.min(6, Math.max(1, Math.round(input.horizon)));
	const teams = new Map(input.teams.map((t) => [t.id, t]));
	const upcomingEvents = [...new Set(input.fixtures.filter((f) => !f.finished && f.event != null).map((f) => f.event))].sort((a, b) => a - b);
	const window = new Set(upcomingEvents.slice(0, horizon));
	const byTeam = /* @__PURE__ */ new Map();
	for (const fx of input.fixtures) {
		if (fx.event == null || !window.has(fx.event)) continue;
		const home = teams.get(fx.team_h);
		const away = teams.get(fx.team_a);
		if (!home || !away) continue;
		const homeChip = {
			opp: away.short_name,
			home: true,
			diff: fx.team_h_difficulty,
			event: fx.event
		};
		const awayChip = {
			opp: home.short_name,
			home: false,
			diff: fx.team_a_difficulty,
			event: fx.event
		};
		byTeam.set(fx.team_h, [...byTeam.get(fx.team_h) ?? [], homeChip]);
		byTeam.set(fx.team_a, [...byTeam.get(fx.team_a) ?? [], awayChip]);
	}
	const nextEvent = input.events.find((e) => e.is_next) ?? input.events.find((e) => e.is_current) ?? input.events.find((e) => !e.finished);
	const gameweek = nextEvent ? horizon === 1 ? nextEvent.name : `${nextEvent.name} +${horizon - 1}` : `Next ${horizon}`;
	return {
		players: input.elements.filter((el) => el.element_type >= 1 && el.element_type <= 4 && el.now_cost > 0).map((el) => {
			const team = teams.get(el.team);
			const fixtures = (byTeam.get(el.team) ?? []).sort((a, b) => a.event - b.event);
			const ep = num(el.ep_next);
			const form = num(el.form);
			const ppg = num(el.points_per_game);
			const ownership = num(el.selected_by_percent);
			let availability = (el.chance_of_playing_next_round ?? el.chance_of_playing_this_round ?? 100) / 100;
			if (el.status === "u" || el.status === "s") availability = Math.min(availability, .04);
			else if (el.status === "i") availability = Math.min(availability, .18);
			else if (el.status === "d") availability = Math.min(availability, .72);
			if (el.minutes > 0 && el.minutes < 180) availability *= .86;
			const grouped = /* @__PURE__ */ new Map();
			for (const fx of fixtures) grouped.set(fx.event, [...grouped.get(fx.event) ?? [], fx]);
			const gws = [...grouped.entries()].sort((a, b) => a[0] - b[0]);
			let xp = 0;
			gws.forEach(([, chips], idx) => {
				const avgEase = chips.reduce((s, c) => s + easeOf(c.diff), 0) / chips.length;
				if (idx === 0 && ep > 0) xp += (ep * .78 * (avgEase / easeOf(3)) + (form * .14 + ppg * .08) * chips.length) * availability;
				else {
					const rate = form * .5 + ppg * .38 + Math.max(ep, form, 1.5) * .08;
					for (const chip of chips) xp += rate * easeOf(chip.diff) * availability;
				}
			});
			if (gws.length === 0) xp = (form * .15 + ppg * .1) * availability;
			if (input.mode === "template") xp *= 1 + Math.min(ownership, 55) / 220;
			if (input.mode === "differential" && ownership > 12) xp *= 1 - Math.min(ownership - 12, 45) / 120;
			return {
				id: el.id,
				name: el.web_name,
				teamId: el.team,
				team: team?.short_name ?? "???",
				pos: el.element_type,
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
				fixtures
			};
		}),
		gameweek
	};
}
var FORMATIONS = [];
for (let d = 3; d <= 5; d++) for (let m = 2; m <= 5; m++) for (let f = 1; f <= 3; f++) if (d + m + f === 10) FORMATIONS.push([
	d,
	m,
	f
]);
function clubOk(squad, extra) {
	const counts = /* @__PURE__ */ new Map();
	for (const p of squad) counts.set(p.teamId, (counts.get(p.teamId) ?? 0) + 1);
	if (extra) counts.set(extra.teamId, (counts.get(extra.teamId) ?? 0) + 1);
	for (const n of counts.values()) if (n > 3) return false;
	return true;
}
function cheapestByPos(pool) {
	const out = {
		1: 40,
		2: 40,
		3: 45,
		4: 45
	};
	for (const p of pool) out[p.pos] = Math.min(out[p.pos], p.priceTenths);
	return out;
}
function buildSquad(players, budgetTenths = 1e3) {
	const pool = [...players].filter((p) => p.xp > .3).sort((a, b) => b.xp - a.xp);
	const floors = cheapestByPos(players);
	const slots = { ...NEED };
	const squad = [];
	let spent = 0;
	const remainingMin = () => {
		let min = 0;
		Object.keys(slots).forEach((pos) => {
			const key = Number(pos);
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
	Object.keys(slots).forEach((raw) => {
		const pos = Number(raw);
		while (slots[pos] > 0) {
			const candidate = [...players].filter((p) => p.pos === pos && !used.has(p.id) && clubOk(squad, p)).sort((a, b) => a.priceTenths - b.priceTenths || b.xp - a.xp).find((p) => spent + p.priceTenths <= budgetTenths);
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
			const alternatives = pool.filter((p) => p.pos === current.pos && !currentIds.has(p.id) && p.xp > current.xp + .15).slice(0, 12);
			for (const alt of alternatives) {
				const next = squad.slice();
				next[i] = alt;
				if (next.reduce((s, p) => s + p.priceTenths, 0) > budgetTenths) continue;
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
function pickXi(squad) {
	const byPos = (pos) => squad.filter((p) => p.pos === pos).sort((a, b) => b.xp - a.xp);
	let best = null;
	const gks = byPos(1);
	const defs = byPos(2);
	const mids = byPos(3);
	const fwds = byPos(4);
	const gk = gks[0];
	if (!gk) return {
		xi: [],
		bench: squad,
		formation: "—",
		captainId: 0,
		viceId: 0,
		xiXp: 0
	};
	for (const [d, m, f] of FORMATIONS) {
		if (defs.length < d || mids.length < m || fwds.length < f) continue;
		const xi = [
			gk,
			...defs.slice(0, d),
			...mids.slice(0, m),
			...fwds.slice(0, f)
		];
		const score = xi.reduce((s, p) => s + p.xp, 0);
		if (!best || score > best.score) best = {
			xi,
			formation: `${d}-${m}-${f}`,
			score
		};
	}
	const xi = best?.xi ?? squad.slice(0, 11);
	const xiIds = new Set(xi.map((p) => p.id));
	const benchPool = squad.filter((p) => !xiIds.has(p.id));
	const benchGk = benchPool.find((p) => p.pos === 1);
	const benchOut = benchPool.filter((p) => p.pos !== 1).sort((a, b) => b.xp - a.xp);
	const bench = [...benchGk ? [benchGk] : [], ...benchOut];
	const ranked = [...xi].sort((a, b) => b.xp - a.xp);
	const captain = ranked[0];
	const vice = ranked[1];
	const xiXp = xi.reduce((s, p) => s + p.xp, 0) + (captain?.xp ?? 0);
	return {
		xi,
		bench,
		formation: best?.formation ?? "—",
		captainId: captain?.id ?? 0,
		viceId: vice?.id ?? 0,
		xiXp: Math.round(xiXp * 10) / 10
	};
}
function planSquad(players, gameweek, horizon, mode) {
	const squad = buildSquad(players);
	const picked = pickXi(squad);
	const cost = squad.reduce((s, p) => s + p.priceTenths, 0);
	const totalXp = Math.round(squad.reduce((s, p) => s + p.xp, 0) * 10) / 10;
	return {
		squad,
		...picked,
		totalXp,
		cost: cost / 10,
		bank: Math.round(1e3 - cost) / 10,
		gameweek,
		horizon,
		mode
	};
}
var TTL = 6e5;
var cache = null;
async function loadRaw() {
	if (cache && Date.now() - cache.at < TTL) return cache;
	const headers = { "User-Agent": "LineupLab/1.0 (fantasy squad planner)" };
	const [bootRes, fixRes] = await Promise.all([fetch("https://fantasy.premierleague.com/api/bootstrap-static/", { headers }), fetch("https://fantasy.premierleague.com/api/fixtures/", { headers })]);
	if (!bootRes.ok || !fixRes.ok) throw new Error("The Premier League feed is unavailable right now. Try again shortly.");
	const bootstrap = await bootRes.json();
	const fixtures = await fixRes.json();
	cache = {
		at: Date.now(),
		bootstrap,
		fixtures
	};
	return cache;
}
var MODES = /* @__PURE__ */ new Set([
	"balanced",
	"template",
	"differential"
]);
var recommendSquad_createServerFn_handler = createServerRpc({
	id: "30b4eb913a4f812f3726375a5037591456e8f3bb58bdffe0371e6512da2dbc0d",
	name: "recommendSquad",
	filename: "src/lib/fpl/recommend.ts"
}, (opts) => recommendSquad.__executeServer(opts));
var recommendSquad = createServerFn({ method: "POST" }).validator((input) => {
	const raw = input ?? {};
	const horizon = Number(raw.horizon ?? 3);
	const mode = MODES.has(raw.mode) ? raw.mode : "balanced";
	if (!Number.isFinite(horizon)) throw new Error("Pick a horizon between 1 and 6 gameweeks.");
	return {
		horizon: Math.min(6, Math.max(1, Math.round(horizon))),
		mode
	};
}).handler(recommendSquad_createServerFn_handler, async ({ data }) => {
	const { bootstrap, fixtures } = await loadRaw();
	const { players, gameweek } = scorePlayers({
		elements: bootstrap.elements,
		teams: bootstrap.teams,
		events: bootstrap.events,
		fixtures,
		horizon: data.horizon,
		mode: data.mode
	});
	const plan = planSquad(players, gameweek, data.horizon, data.mode);
	if (plan.squad.length < 15) throw new Error("Could not fill a legal 15-man squad from the current player pool.");
	return plan;
});
//#endregion
export { recommendSquad_createServerFn_handler };
