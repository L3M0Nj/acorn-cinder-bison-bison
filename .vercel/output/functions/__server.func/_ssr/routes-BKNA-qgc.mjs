import { i as __toESM } from "../_runtime.mjs";
import { b as require_jsx_runtime, q as require_react } from "../_libs/@tanstack/react-router+[...].mjs";
import { n as TSS_SERVER_FUNCTION, r as getServerFnById, t as createServerFn } from "./ssr.mjs";
import { a as RefreshCw, i as Shield, o as Crown, r as Sparkles, t as Users } from "../_libs/lucide-react.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/routes-BKNA-qgc.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var createSsrRpc = (functionId) => {
	const url = "/_serverFn/" + functionId;
	const serverFnMeta = { id: functionId };
	const fn = async (...args) => {
		return (await getServerFnById(functionId, { origin: "server" }))(...args);
	};
	return Object.assign(fn, {
		url,
		serverFnMeta,
		[TSS_SERVER_FUNCTION]: true
	});
};
var MODES$1 = /* @__PURE__ */ new Set([
	"balanced",
	"template",
	"differential"
]);
var recommendSquad = createServerFn({ method: "POST" }).validator((input) => {
	const raw = input ?? {};
	const horizon = Number(raw.horizon ?? 3);
	const mode = MODES$1.has(raw.mode) ? raw.mode : "balanced";
	if (!Number.isFinite(horizon)) throw new Error("Pick a horizon between 1 and 6 gameweeks.");
	return {
		horizon: Math.min(6, Math.max(1, Math.round(horizon))),
		mode
	};
}).handler(createSsrRpc("30b4eb913a4f812f3726375a5037591456e8f3bb58bdffe0371e6512da2dbc0d"));
var HORIZONS = [
	1,
	3,
	5
];
var MODES = [
	{
		id: "balanced",
		label: "Balanced",
		hint: "Form, price and fixtures"
	},
	{
		id: "template",
		label: "Template",
		hint: "Lean into high ownership"
	},
	{
		id: "differential",
		label: "Differential",
		hint: "Fade the template"
	}
];
function Home() {
	const [horizon, setHorizon] = (0, import_react.useState)(3);
	const [mode, setMode] = (0, import_react.useState)("balanced");
	const [plan, setPlan] = (0, import_react.useState)(null);
	const [error, setError] = (0, import_react.useState)(null);
	const [tick, setTick] = (0, import_react.useState)(0);
	const [loading, setLoading] = (0, import_react.useState)(true);
	(0, import_react.useEffect)(() => {
		let cancelled = false;
		setLoading(true);
		setError(null);
		recommendSquad({ data: {
			horizon,
			mode
		} }).then((next) => {
			if (!cancelled) setPlan(next);
		}).catch((err) => {
			if (!cancelled) setError(err instanceof Error ? err.message : "Could not build a squad.");
		}).finally(() => {
			if (!cancelled) setLoading(false);
		});
		return () => {
			cancelled = true;
		};
	}, [
		horizon,
		mode,
		tick
	]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
		className: "mx-auto min-h-screen max-w-6xl px-4 py-6 sm:px-6 sm:py-10",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm font-medium tracking-wide text-primary uppercase",
						children: "Fantasy Premier League"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "mt-1 font-display text-4xl font-semibold tracking-tight text-fg sm:text-5xl",
						children: "Lineup Lab"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 max-w-xl text-muted",
						children: "A legal £100m squad built from live FPL prices, form and the fixture run ahead. Captain counts double."
					})
				] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex flex-wrap gap-2",
					children: HORIZONS.map((n) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => setHorizon(n),
						className: `min-h-11 rounded-full px-4 text-sm font-semibold ${horizon === n ? "bg-primary text-primary-ink" : "bg-surface text-fg ring-1 ring-border"}`,
						children: n === 1 ? "Next GW" : `${n} GWs`
					}, n))
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-6 grid gap-2 sm:grid-cols-3",
				children: MODES.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => setMode(item.id),
					className: `min-h-11 rounded-2xl px-4 py-3 text-left ring-1 ${mode === item.id ? "bg-surface-2 text-fg ring-primary" : "bg-surface text-fg ring-border"}`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "block text-sm font-semibold",
						children: item.label
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "block text-sm text-muted",
						children: item.hint
					})]
				}, item.id))
			}),
			error && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-6 flex items-center justify-between gap-4 rounded-2xl bg-surface px-4 py-3 ring-1 ring-danger",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-fg",
					children: error
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					className: "inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-ink",
					onClick: () => setTick((n) => n + 1),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "size-4" }), "Retry"]
				})]
			}),
			loading && !plan && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Skeleton, {}),
			plan && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: `mt-6 ${loading ? "opacity-60" : ""}`,
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid gap-3 sm:grid-cols-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "size-4" }),
								label: "XI over window",
								value: plan.xiXp.toFixed(1)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "size-4" }),
								label: "Squad points",
								value: plan.totalXp.toFixed(1)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shield, { className: "size-4" }),
								label: "Formation",
								value: plan.formation
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Crown, { className: "size-4" }),
								label: "In the bank",
								value: `£${plan.bank.toFixed(1)}m`
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "mt-3 text-sm text-muted",
						children: [
							"Window: ",
							plan.gameweek,
							". Squad value £",
							plan.cost.toFixed(1),
							"m. Projection is a model, not a guarantee — check flags before the deadline."
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-5",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pitch, { plan })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "mt-8 font-display text-2xl text-fg",
						children: "Full squad"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
						className: "mt-3 divide-y divide-border overflow-hidden rounded-2xl bg-surface ring-1 ring-border",
						children: plan.squad.slice().sort((a, b) => b.xp - a.xp).map((player) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlayerRow, {
							player,
							plan
						}, player.id))
					})
				]
			})
		]
	});
}
function Stat({ icon, label, value }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "rounded-2xl bg-surface px-4 py-3 ring-1 ring-border",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center gap-2 text-sm text-muted",
			children: [icon, label]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mt-1 font-display text-3xl text-fg",
			children: value
		})]
	});
}
function roleOf(player, plan) {
	if (player.id === plan.captainId) return "C";
	if (player.id === plan.viceId) return "VC";
	if (!plan.xi.some((p) => p.id === player.id)) return "Bench";
	return null;
}
function PlayerChip({ player, plan }) {
	const role = roleOf(player, plan);
	const next = player.fixtures[0];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "w-20 text-center sm:w-24",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "relative mx-auto flex h-11 w-16 items-center justify-center rounded-t-lg bg-fg text-primary-ink sm:h-12 sm:w-20",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-xs font-bold tracking-wide",
				children: player.team
			}), role && role !== "Bench" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "absolute -top-2 -right-2 flex size-6 items-center justify-center rounded-full bg-accent text-xs font-bold text-accent-ink",
				children: role
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "rounded-b-lg bg-bg px-1 py-1 ring-1 ring-border",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "truncate text-xs font-semibold text-fg",
					children: player.name
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs font-medium text-primary",
					children: player.xp.toFixed(1)
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-xs text-muted",
					children: [
						"£",
						player.price.toFixed(1),
						next ? ` · ${next.opp} ${next.home ? "H" : "A"}` : ""
					]
				})
			]
		})]
	});
}
function Pitch({ plan }) {
	const rows = [];
	for (const pos of [
		1,
		2,
		3,
		4
	]) {
		const line = plan.xi.filter((p) => p.pos === pos);
		if (line.length) rows.push(line);
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "relative overflow-hidden rounded-3xl bg-pitch-deep px-2 py-6 ring-1 ring-border sm:px-6 sm:py-8",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "pointer-events-none absolute inset-6 rounded-full border border-line/40 sm:inset-10" }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "pointer-events-none absolute inset-x-6 top-1/2 border-t border-line/40 sm:inset-x-10" }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "relative flex flex-col gap-5",
				children: rows.map((line) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex flex-wrap items-start justify-center gap-2 sm:gap-4",
					children: line.map((player) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlayerChip, {
						player,
						plan
					}, player.id))
				}, line[0]?.pos))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "relative mt-6 border-t border-line/30 pt-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mb-3 text-center text-xs font-semibold tracking-wide text-line uppercase",
					children: "Bench"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex flex-wrap justify-center gap-2 sm:gap-4",
					children: plan.bench.map((player) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlayerChip, {
						player,
						plan
					}, player.id))
				})]
			})
		]
	});
}
function PlayerRow({ player, plan }) {
	const role = roleOf(player, plan);
	const flagged = player.status !== "a" && player.status !== "";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
		className: "flex items-center gap-3 px-4 py-3",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "w-10 shrink-0 text-xs font-bold text-muted",
				children: player.posLabel
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "min-w-0 flex-1",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "truncate font-semibold text-fg",
					children: [
						player.name,
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "ml-2 font-medium text-muted",
							children: player.team
						}),
						role && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "ml-2 rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-accent-ink",
							children: role
						}),
						flagged && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "ml-2 text-xs font-semibold text-danger",
							children: player.chance != null ? `${player.chance}%` : player.status.toUpperCase()
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "truncate text-sm text-muted",
					children: [player.fixtures.length ? player.fixtures.slice(0, plan.horizon).map((fx) => `${fx.opp} (${fx.home ? "H" : "A"}) ${fx.diff}`).join(" · ") : "No fixture in window", player.news ? ` — ${player.news}` : ""]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "text-right",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "font-semibold text-primary",
					children: player.xp.toFixed(1)
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-xs text-muted",
					children: [
						"£",
						player.price.toFixed(1),
						"m"
					]
				})]
			})
		]
	});
}
function Skeleton() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mt-6 space-y-3",
		"aria-hidden": true,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "grid gap-3 sm:grid-cols-4",
			children: Array.from({ length: 4 }).map((_, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-20 animate-pulse rounded-2xl bg-surface" }, i))
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-96 animate-pulse rounded-3xl bg-surface" })]
	});
}
//#endregion
export { Home as component };
