// Reads stored measurement batches and builds the funnel per version: how far each journey got, the last
// station measured, how it ended (only from signals that were actually sent), and which route it took.
// Usage:
//   node scripts/funnel.mjs --dir <folder with batch .json files> [--source real|synthetic|all] [--out report.md] [--json out.json]
//   node scripts/funnel.mjs --blob [--env .env.measure.local] [--save <folder>] [--source ...] [--out ...]
// The token is read from the env file into memory and never printed. Not deployed (.vercelignore excludes scripts/).
import { readFileSync, readdirSync, statSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { FAMILIES, COLLECTION, LIMITS, kindOf, validatePayload } from "../measure-codes.js";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "..");

// Observed stages in order. A journey's furthest stage is the highest rank it reached.
export const STAGES = [
 ["arrive", "הגיע לדף"],
 ["start", "בחר נקודת התחלה"],
 ["input", "מסך התיאור"],
 ["results", "קיבל כיוונים"],
 ["offer", "מסך ההצעה"],
 ["support", "אישר כיוון לבדיקה"],
 ["buyer", "מסך הקהל"],
 ["access", "מסך הגישה לקונה"],
 ["demand", "מסך הביקוש"],
 ["ability", "מסך היכולת"],
 ["ready", "הגיע לצעד הבא"],
 ["copy", "העתיק טיוטה, סטטוס או צעד"],
];
const RANK = Object.fromEntries(STAGES.map(([k], i) => [k, i]));
const VALUE_RANK = RANK.results;

// Each route is a different product: the local rules and the model write different directions.
export const ROUTES = [
 ["local", "מקומי, בלי מודל"],
 ["model", "מודל (Claude)"],
 ["mixed", "עבר בין מקומי למודל"],
 ["none", "בלי מסך כיוונים (נכנס עם כיוון קיים)"],
];

// How a journey ended, only from what was sent. Silence is "unknown", never "stuck".
export const OUTCOMES = [
 ["task", "השלים משימה: העתיק טיוטה, סטטוס או צעד"],
 ["left_after_value", "יצא אחרי שקיבל כיוונים או הערכה, בלי העתקה"],
 ["left_before_value", "נטישה: יצא לפני שקיבל כיוונים"],
 ["unknown", "לא ידוע: לא הגיע סימן סיום"],
];

// File sets behind the three versions every report names.
export const VERSION_SETS = {
 engine: ["api/_lib/engine.js", "api/_lib/market-context.js", "api/_lib/limits.js", "api/value.js"],
 interface: ["index.html", "app.js", "style.css", "decision-ux.js", "interaction-ux.js", "journey-shell.js", "inference-trace.js", "tool-return.js", "transition-ownership.js", "privacy.js", "privacy.html"],
 measurement: ["measure.js", "measure-codes.js", "api/event.js"],
};

// What this version cannot measure at all, whatever the data says.
export const NOT_MEASURABLE = [
 "מי שלא סימן הסכמה, או נכנס בלי סימון המדידה: אין עליו אף רשומה, ולכן אין שיעור הסכמה ואין מספר מבקרים.",
 "חזרה לכלי ביום אחר: המזהה נעלם בסגירת הדף, וכל כניסה היא מסע חדש.",
 "למה מישהו יצא, ואם מצא ערך: נמדד רק שהדף הוסתר או נסגר.",
 "תוצאה בעולם (פנייה שנשלחה, שיחה, מחיר) כ«אומת»: רק בקידוד השדה, לא בכלי.",
 "איכות הכיוונים, של המודל או של המסלול המקומי: תוכן לא נשמר.",
 "מכשיר, דפדפן ומקור הגעה: לא נשלחים.",
 "התשובות במסך היכולת: נרשם רק שהמסך הופיע.",
 "בחירת בעלות על הכיוון (proposed, same, reframe): מוגדרת ברשימה, אבל הצופה שולח רק «זה לא מתאר את מה שעשיתי» (reject).",
];

export function stageOf(family, value) {
 if (family === "arrive") return "arrive";
 if (family === "start") return "start";
 if (family === "screen" && value !== "other") return value;
 if (family === "gate" && value === "confirmed") return "support";
 if (family === "copy") return "copy";
 return null;
}

export function routeOf(events) {
 const first = events.find(([f]) => f === "route");
 if (!first) return "none";
 return events.some(([f, v]) => f === "method_switch" && (v === "to_model" || v === "to_local")) ? "mixed" : first[1];
}

export function outcomeOf(j) {
 if (j.events.some(([f]) => f === "copy")) return "task";
 if (!j.last || j.last[0] !== "exit") return "unknown";
 return j.furthest !== null && RANK[j.furthest] >= VALUE_RANK ? "left_after_value" : "left_before_value";
}

/** Groups clean records by journey id; drops anything that fails the same validation the server runs. */
export function buildJourneys(records) {
 const byId = new Map();
 for (const r of records) {
  const clean = validatePayload({ j: r.j, s: r.s, f: r.f, q: r.q, e: r.e });
  if (!clean) continue;
  const key = clean.j;
  if (!byId.has(key)) byId.set(key, { j: key, s: clean.s, v: r.v || "?", d: new Set(), f: clean.f, batches: new Map() });
  const x = byId.get(key);
  x.d.add(typeof r.d === "string" ? r.d : "not_recorded");
  x.batches.set(clean.q, clean.e);
 }
 const out = [];
 for (const x of byId.values()) {
  const seqs = [...x.batches.keys()].sort((a, b) => a - b);
  const events = seqs.flatMap(q => x.batches.get(q));
  const max = seqs.length ? seqs[seqs.length - 1] : -1;
  const missing = [];
  for (let q = 0; q <= max; q++) if (!x.batches.has(q)) missing.push(q);
  let furthest = null, lastScreen = null;
  const observed = [], reported = [], stages = new Set();
  for (const [family, value, t] of events) {
   const st = stageOf(family, value);
   if (st) stages.add(st);
   if (st && (furthest === null || RANK[st] > RANK[furthest])) furthest = st;
   if (family === "screen") lastScreen = value;
   (kindOf(family, value) === "reported" ? reported : observed).push([family, value, t]);
  }
  const last = events[events.length - 1] || null;
  // Active seconds at the first event at or past each stage, the same "at least this far" rule as reached.
  const at = {};
  for (const [k] of STAGES) {
   const e = events.find(([family, value]) => { const st = stageOf(family, value); return st && RANK[st] >= RANK[k]; });
   if (e) at[k] = e[2];
  }
  const j = { j: x.j, s: x.s, v: x.v, d: [...x.d].sort(), f: x.f, events, observed, reported, stages: [...stages], furthest, lastScreen, last, seconds: last ? last[2] : 0, at, batches: seqs.length, missing, capped: max === LIMITS.maxSeq };
  j.route = routeOf(events);
  j.outcome = outcomeOf(j);
  out.push(j);
 }
 return out.sort((a, b) => a.j.localeCompare(b.j));
}

export function versionKey(j) {
 return j.v + (j.f.length ? " +" + j.f.join("+") : "");
}

function stageCounts(list) {
 const reached = STAGES.map(([k]) => list.filter(j => j.furthest !== null && RANK[j.furthest] >= RANK[k]).length);
 const seen = STAGES.map(([k]) => list.filter(j => j.stages.includes(k)).length);
 const lastMeasured = {};
 for (const j of list) lastMeasured[j.furthest || "none"] = (lastMeasured[j.furthest || "none"] || 0) + 1;
 return { seen, reached, lastMeasured };
}

/** Time to a stage over journeys whose batches all arrived. One that never got there is counted, never given a time. */
export function timeTo(list, stage) {
 const whole = list.filter(j => !j.missing.length && !j.capped);
 const times = whole.filter(j => stage in j.at).map(j => j.at[stage]).sort((a, b) => a - b);
 const n = times.length, mid = Math.floor(n / 2);
 return {
  n,
  median: n ? (n % 2 ? times[mid] : (times[mid - 1] + times[mid]) / 2) : null,
  min: n ? times[0] : null,
  max: n ? times[n - 1] : null,
  notReached: whole.length - n,
  incomplete: list.length - whole.length,
 };
}

/** Per version: stage counts for everyone up to the directions, then per route from the directions on,
 *  how journeys ended, what was reported, and lost batches. Routes are never added together. */
export function funnel(journeys) {
 const groups = new Map();
 for (const j of journeys) {
  const k = versionKey(j);
  if (!groups.has(k)) groups.set(k, []);
  groups.get(k).push(j);
 }
 const result = [];
 for (const [version, list] of groups) {
  const all = stageCounts(list);
  const routes = [];
  for (const [route] of ROUTES) {
   const sub = list.filter(j => j.furthest !== null && RANK[j.furthest] >= VALUE_RANK && j.route === route);
   if (sub.length) routes.push({ route, n: sub.length, ...stageCounts(sub), time: { ready: timeTo(sub, "ready"), copy: timeTo(sub, "copy") } });
  }
  const outcomes = {};
  for (const j of list) {
   const r = j.furthest !== null && RANK[j.furthest] >= VALUE_RANK ? j.route : "before_directions";
   outcomes[r] = outcomes[r] || {};
   outcomes[r][j.outcome] = (outcomes[r][j.outcome] || 0) + 1;
  }
  const reportedCounts = {};
  for (const j of list) for (const [family, value] of j.reported) {
   const key = family + ":" + value;
   reportedCounts[key] = (reportedCounts[key] || 0) + 1;
  }
  const deployments = [...new Set(list.flatMap(j => j.d))].sort();
  result.push({ version, commit: list[0].v, n: list.length, deployments, ...all, time: { results: timeTo(list, "results") }, routes, outcomes, reportedCounts, lostBatches: list.reduce((a, j) => a + j.missing.length, 0), capped: list.filter(j => j.capped).length });
 }
 return result;
}

/** The last commit at or before `commit` that touched each file set. "לא ידוע" when the commit is not a git commit here. */
export function versionsOf(commit, git = args => execFileSync("git", ["-C", REPO, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] })) {
 const out = {};
 for (const [name, files] of Object.entries(VERSION_SETS)) {
  try {
   if (!/^[0-9a-f]{7,40}$/.test(commit)) throw new Error("not a commit");
   out[name] = git(["log", "-1", "--format=%h", commit, "--", ...files]).trim() || "לא ידוע";
  } catch { out[name] = "לא ידוע"; }
 }
 return out;
}

/** Families that appeared in the data, and families that are defined but never appeared. */
export function measuredFamilies(journeys) {
 const counts = {};
 for (const j of journeys) {
  const seenHere = new Set();
  for (const [family] of j.events) {
   counts[family] = counts[family] || { events: 0, journeys: 0 };
   counts[family].events++;
   if (!seenHere.has(family)) { seenHere.add(family); counts[family].journeys++; }
  }
 }
 const absent = Object.keys(FAMILIES).filter(f => !counts[f]);
 return { counts, absent };
}

const ROUTE_LABEL = Object.fromEntries(ROUTES);
const OUTCOME_LABEL = Object.fromEntries(OUTCOMES);
const TIME_NOTE = "שניות שבהן הדף היה גלוי, בקפיצות של 5, מהכניסה לדף ועד האירוע הראשון בתחנה הזו או אחריה. זמן שבו הדף הוסתר לא נספר, ולכן זה לא זמן שעון. מסע שלא הגיע נספר ב«לא הגיעו» ולא מקבל זמן משוער. מסע שאבדה בו אצווה, או שהגיע לתקרת האצוות, לא נכלל בזמנים, כי ייתכן שהתחנה הייתה בחלק שלא נשמר.";
const TIME_HEAD = "| עד | הגיעו | חציון שניות | הכי מהר עד הכי לאט | לא הגיעו | לא נכללו (אצווה חסרה) |";
const timeRow = (label, t) => `| ${label} | ${t.n} | ${t.median ?? "-"} | ${t.n ? t.min + " עד " + t.max : "-"} | ${t.notReached} | ${t.incomplete} |`;
const DEPLOY_LABEL = d => d === "not_recorded" ? "לא נרשם (רשומה מלפני שהפריסה נרשמה)" : d === "unknown" ? "לא ידוע" : d;

export function renderMarkdown(journeys, source, opts = {}) {
 const versions = opts.versions || (c => versionsOf(c));
 const lines = [];
 const f = funnel(journeys);
 const batches = journeys.reduce((a, j) => a + j.batches, 0);
 lines.push(`# משפך המצפן לפי גרסה (${source})`, "");
 lines.push(`נוצר: ${new Date().toISOString().slice(0, 16)}Z. מקור: אצוות שנשמרו באחסון הפרטי של הפרויקט. ${journeys.length} מסעות.`, "");
 lines.push(`מי נספר: רק מי שפתח את הכלי עם סימון מדידה ${source === "synthetic" ? "לניסוי (measure=test)" : "(measure=1)"} וסימן את תיבת ההסכמה. מי שלא סימן, או נכנס בלי הסימון, לא נספר כאן בכלל. סינתטי ואמיתי לא מתערבבים.`, "");
 lines.push("שלושה סוגים לא מתערבבים: **נצפה** (מה שהדף ראה שהאדם עשה), **דווח** (מה שהאדם אמר על העולם), **אומת** (תוצאה שנבדקה מחוץ לכלי). הכלי לא מייצר «אומת» אף פעם; זה נרשם רק ב-field_coding_local.csv.", "");
 lines.push("«התחנה האחרונה שנמדדה» היא רק המקום האחרון שנקלט. הדוח לא מסיק שמישהו נתקע: היעדר אירוע נוסף יכול להיות יציאה, הפסקת מדידה, דף שנשאר פתוח או אצווה שאבדה. סיום נקבע רק מסימן שנשלח: העתקה, או הסתרה וסגירה של הדף.", "");
 lines.push(`**אחסון:** ${batches} אצוות בדוח הזה. כל אצווה היא פעולת כתיבה אחת; בחבילת Hobby יש 2,000 כאלה ל-30 יום, משותפות לכל הפרויקטים בחשבון, ובחריגה האחסון ננעל עד שיעברו 30 יום, בלי חיוב. כל מסע מוגבל ל-${LIMITS.maxSeq + 1} אצוות, וכל כתובת ל-30 בקשות ב-10 דקות. האיסוף נעצר ב-${COLLECTION.endsAt.slice(0, 10)} (חצות, שעון ישראל), והמחיקה עד ${COLLECTION.deleteBy}.`, "");
 for (const g of f) {
  const v = versions(g.commit);
  lines.push(`## גרסה ${g.version}: ${g.n} מסעות`, "");
  lines.push(`קוד ${g.commit} · פריסה ${g.deployments.map(DEPLOY_LABEL).join(", ")} · מנוע ${v.engine} · ממשק ${v.interface} · מדידה ${v.measurement}`, "");
  lines.push("### עד קבלת הכיוונים: כל המסעות בגרסה", "");
  lines.push("| תחנה (נצפה) | ראו בפועל | התקדמו לפחות עד כאן | התחנה האחרונה שנמדדה |", "|---|---|---|---|");
  for (const [k, label] of STAGES.slice(0, VALUE_RANK + 1)) {
   const i = RANK[k];
   lines.push(`| ${label} | ${g.seen[i]} | ${g.reached[i]} | ${k === "results" ? "לפי מסלול, למטה" : g.lastMeasured[k] || 0} |`);
  }
  if (g.lastMeasured.none) lines.push(`| בלי אף תחנה | 0 | 0 | ${g.lastMeasured.none} |`);
  lines.push("");
  lines.push("### זמן עד ערך (נצפה)", "", TIME_NOTE, "");
  lines.push(TIME_HEAD, "|---|---|---|---|---|---|");
  lines.push(timeRow("עד הכיוונים (הערך הראשון)", g.time.results), "");
  lines.push("### מקבלת הכיוונים והלאה, לפי מסלול", "", "כל מסלול הוא מוצר אחר: המסלול המקומי והמודל כותבים כיוונים שונים. אין השוואה בין הטבלאות ואין סכום שלהן.", "");
  if (!g.routes.length) lines.push("אף מסע בגרסה הזו לא הגיע לכיוונים.", "");
  for (const r of g.routes) {
   lines.push(`#### מסלול: ${ROUTE_LABEL[r.route]}: ${r.n} מסעות`, "");
   lines.push("| תחנה (נצפה) | ראו בפועל | התקדמו לפחות עד כאן | התחנה האחרונה שנמדדה |", "|---|---|---|---|");
   for (const [k, label] of STAGES.slice(VALUE_RANK)) {
    const i = RANK[k];
    lines.push(`| ${label} | ${r.seen[i]} | ${r.reached[i]} | ${r.lastMeasured[k] || 0} |`);
   }
   lines.push("", "זמן מהכניסה לדף, רק במסעות של המסלול הזה:", "", TIME_HEAD, "|---|---|---|---|---|---|");
   lines.push(timeRow("עד הצעד הבא (הערך המלא)", r.time.ready), timeRow("עד העתקה (הערך בשימוש)", r.time.copy));
   lines.push("");
  }
  lines.push("מסך הקהל ומסך היכולת מופיעים רק בחלק מהמסלולים, ולכן «התקדמו לפחות עד כאן» יכול להיות גדול מ«ראו בפועל».", "");
  lines.push("### איך הסתיים כל מסע (רק מסימנים שנשלחו)", "");
  lines.push(`| קבוצה | ${OUTCOMES.map(([, l]) => l).join(" | ")} |`, `|---|${OUTCOMES.map(() => "---").join("|")}|`);
  for (const [key, counts] of Object.entries(g.outcomes)) {
   const label = key === "before_directions" ? "לא הגיע לכיוונים" : "מסלול: " + ROUTE_LABEL[key];
   lines.push(`| ${label} | ${OUTCOMES.map(([o]) => counts[o] || 0).join(" | ")} |`);
  }
  lines.push("", "«יצא» פירושו שהדף הוסתר או נסגר (מעבר ללשונית אחרת, לאפליקציה אחרת או סגירה), ואחריו לא נקלט דבר. «לא ידוע» כולל דף שעוד פתוח, סגירה בלי סימן, אצווה שאבדה ומי שהפסיק את המדידה.", "");
  lines.push("**דווח בכלי** (לא אומת):", "");
  const rep = Object.entries(g.reportedCounts).sort();
  lines.push(rep.length ? rep.map(([k, n]) => `- ${k}: ${n}`).join("\n") : "- אין דיווחים בגרסה הזאת", "");
  lines.push(`**אומת:** 0 מהכלי. **אצוות שאבדו בדרך:** ${g.lostBatches}. **מסעות שהגיעו לתקרה של ${LIMITS.maxSeq + 1} אצוות** (מה שקרה אחריה לא נשמר): ${g.capped}.`, "");
 }
 const m = measuredFamilies(journeys);
 lines.push("## מה נמדד ומה לא", "", "**נמדד בפועל בדוח הזה:**", "");
 const measured = Object.entries(m.counts).sort();
 lines.push(measured.length ? measured.map(([k, c]) => `- ${k}: ${c.events} אירועים ב-${c.journeys} מסעות`).join("\n") : "- אין אירועים", "");
 lines.push(`**מוגדר בכלי ולא הופיע בדוח הזה:** ${m.absent.length ? m.absent.join(", ") : "אין"}.`, "");
 lines.push("**לא ניתן למדוד בגרסה הזו:**", "", NOT_MEASURABLE.map(x => "- " + x).join("\n"), "");
 lines.push("## כל מסע", "", "| מזהה זמני | גרסה | מסלול | תחנה רחוקה | התחנה האחרונה שנמדדה (מסך) | אירוע אחרון | סיום | שניות פעילות | אצוות | חסרות |", "|---|---|---|---|---|---|---|---|---|---|");
 for (const j of journeys) {
  lines.push(`| ${j.j} | ${versionKey(j)} | ${j.route} | ${j.furthest || "-"} | ${j.lastScreen || "-"} | ${j.last ? j.last[0] + ":" + j.last[1] : "-"} | ${j.outcome} | ${j.seconds} | ${j.batches} | ${j.missing.join(" ") || "0"} |`);
 }
 return lines.join("\n") + "\n";
}

function readDir(dir) {
 const out = [];
 for (const name of readdirSync(dir)) {
  const p = join(dir, name);
  if (statSync(p).isDirectory()) out.push(...readDir(p));
  else if (name.endsWith(".json")) { try { out.push(JSON.parse(readFileSync(p, "utf8"))); } catch {} }
 }
 return out;
}

function readEnvToken(file) {
 if (!existsSync(file)) return {};
 const env = {};
 for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
  const m = line.match(/^\s*(BLOB_READ_WRITE_TOKEN|BLOB_STORE_ID|VERCEL_OIDC_TOKEN)\s*=\s*"?([^"]*)"?\s*$/);
  if (m) env[m[1]] = m[2];
 }
 return env;
}

async function readBlob(envFile, prefix, saveDir) {
 const { list, get } = await import("@vercel/blob");
 const env = readEnvToken(envFile);
 const opts = env.BLOB_READ_WRITE_TOKEN ? { token: env.BLOB_READ_WRITE_TOKEN } : {};
 if (!opts.token) throw new Error("No Blob token in " + envFile + ". Run: vercel env pull " + envFile + " --environment=preview");
 const out = [];
 let cursor;
 do {
  const page = await list({ ...opts, prefix, cursor, limit: 1000 });
  for (const b of page.blobs) {
   const got = await get(b.pathname, { ...opts, access: "private", useCache: false });
   if (!got) continue;
   const text = await new Response(got.stream).text();
   try {
    const rec = JSON.parse(text);
    out.push(rec);
    if (saveDir) { const p = join(saveDir, b.pathname); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, text); }
   } catch {}
  }
  cursor = page.hasMore ? page.cursor : undefined;
 } while (cursor);
 return out;
}

async function main(argv) {
 const arg = name => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : undefined; };
 const source = arg("--source") || "real";
 let records;
 if (argv.includes("--blob")) records = await readBlob(arg("--env") || ".env.measure.local", source === "all" ? "events/" : `events/${source}/`, arg("--save"));
 else if (arg("--dir")) records = readDir(arg("--dir"));
 else throw new Error("Give --dir <folder> or --blob");
 if (source !== "all") records = records.filter(r => r.s === source);
 const journeys = buildJourneys(records);
 const md = renderMarkdown(journeys, source);
 if (arg("--out")) { mkdirSync(dirname(arg("--out")), { recursive: true }); writeFileSync(arg("--out"), md); }
 if (arg("--json")) {
  const f = funnel(journeys).map(g => ({ ...g, versions: versionsOf(g.commit) }));
  mkdirSync(dirname(arg("--json")), { recursive: true });
  writeFileSync(arg("--json"), JSON.stringify({ journeys, funnel: f, measured: measuredFamilies(journeys) }, null, 1));
 }
 process.stdout.write(md);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
 main(process.argv.slice(2)).catch(e => { console.error(String(e && e.message || e)); process.exit(1); });
}
