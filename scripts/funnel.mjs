// Reads stored measurement batches and builds the funnel: per journey, the furthest stage and where it stopped.
// Usage:
//   node scripts/funnel.mjs --dir <folder with batch .json files> [--source real|synthetic|all] [--out report.md] [--json out.json]
//   node scripts/funnel.mjs --blob [--env .env.measure.local] [--save <folder>] [--source ...] [--out ...]
// The token is read from the env file into memory and never printed. Not deployed (.vercelignore excludes scripts/).
import { readFileSync, readdirSync, statSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { kindOf, validatePayload } from "../measure-codes.js";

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

export function stageOf(family, value) {
 if (family === "arrive") return "arrive";
 if (family === "start") return "start";
 if (family === "screen" && value !== "other") return value;
 if (family === "gate" && value === "confirmed") return "support";
 if (family === "copy") return "copy";
 return null;
}

/** Groups clean records by journey id; drops anything that fails the same validation the server runs. */
export function buildJourneys(records) {
 const byId = new Map();
 for (const r of records) {
  const clean = validatePayload({ j: r.j, s: r.s, f: r.f, q: r.q, e: r.e });
  if (!clean) continue;
  const key = clean.j;
  if (!byId.has(key)) byId.set(key, { j: key, s: clean.s, v: r.v || "?", f: clean.f, batches: new Map() });
  byId.get(key).batches.set(clean.q, clean.e);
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
  out.push({ j: x.j, s: x.s, v: x.v, f: x.f, events, observed, reported, stages: [...stages], furthest, lastScreen, last, seconds: last ? last[2] : 0, batches: seqs.length, missing });
 }
 return out.sort((a, b) => a.j.localeCompare(b.j));
}

export function versionKey(j) {
 return j.v + (j.f.length ? " +" + j.f.join("+") : "");
}

/** Per version: how many journeys saw each stage, how many got at least that far, and where they stopped.
 *  Some screens (audience, ability) appear only on some paths, so "got at least that far" can exceed "saw". */
export function funnel(journeys) {
 const groups = new Map();
 for (const j of journeys) {
  const k = versionKey(j);
  if (!groups.has(k)) groups.set(k, []);
  groups.get(k).push(j);
 }
 const result = [];
 for (const [version, list] of groups) {
  const reached = STAGES.map(([k]) => list.filter(j => j.furthest !== null && RANK[j.furthest] >= RANK[k]).length);
  const seen = STAGES.map(([k]) => list.filter(j => j.stages.includes(k)).length);
  const stoppedAt = {};
  for (const j of list) stoppedAt[j.furthest || "none"] = (stoppedAt[j.furthest || "none"] || 0) + 1;
  const reportedCounts = {};
  for (const j of list) for (const [family, value] of j.reported) {
   const key = family + ":" + value;
   reportedCounts[key] = (reportedCounts[key] || 0) + 1;
  }
  result.push({ version, n: list.length, seen, reached, stoppedAt, reportedCounts, lostBatches: list.reduce((a, j) => a + j.missing.length, 0) });
 }
 return result;
}

export function renderMarkdown(journeys, source) {
 const lines = [];
 const f = funnel(journeys);
 lines.push(`# משפך המצפן לפי גרסה (${source})`, "");
 lines.push(`נוצר: ${new Date().toISOString().slice(0, 16)}Z. מקור: אצוות שנשמרו באחסון הפרטי של הפרויקט. ${journeys.length} מסעות.`, "");
 lines.push(`מי נספר: רק מי שפתח את הכלי עם סימון מדידה ${source === "synthetic" ? "לניסוי (measure=test)" : "(measure=1)"} וסימן את תיבת ההסכמה. מי שלא סימן, או נכנס בלי הסימון, לא נספר כאן בכלל. סינתטי ואמיתי לא מתערבבים.`, "");
 lines.push("שלושה סוגים לא מתערבבים: **נצפה** (מה שהדף ראה שהאדם עשה), **דווח** (מה שהאדם אמר על העולם), **אומת** (תוצאה שנבדקה מחוץ לכלי). הכלי לא מייצר «אומת» אף פעם; זה נרשם רק ב-field_coding_local.csv.", "");
 for (const g of f) {
  lines.push(`## גרסה ${g.version}: ${g.n} מסעות`, "");
  lines.push("| תחנה (נצפה) | ראו בפועל | התקדמו לפחות עד כאן | נעצרו כאן |", "|---|---|---|---|");
  STAGES.forEach(([k, label], i) => lines.push(`| ${label} | ${g.seen[i]} | ${g.reached[i]} | ${g.stoppedAt[k] || 0} |`));
  if (g.stoppedAt.none) lines.push(`| בלי אף תחנה | 0 | 0 | ${g.stoppedAt.none} |`);
  lines.push("", "מסך הקהל ומסך היכולת מופיעים רק בחלק מהמסלולים, ולכן «התקדמו לפחות עד כאן» יכול להיות גדול מ«ראו בפועל».");
  lines.push("", "**דווח בכלי** (לא אומת):", "");
  const rep = Object.entries(g.reportedCounts).sort();
  lines.push(rep.length ? rep.map(([k, n]) => `- ${k}: ${n}`).join("\n") : "- אין דיווחים בגרסה הזאת", "");
  lines.push(`**אומת:** 0 מהכלי. **אצוות שאבדו בדרך:** ${g.lostBatches}.`, "");
 }
 lines.push("## כל מסע", "", "| מזהה זמני | גרסה | תחנה רחוקה | מסך אחרון | אירוע אחרון | שניות פעילות | אצוות | חסרות |", "|---|---|---|---|---|---|---|---|");
 for (const j of journeys) {
  lines.push(`| ${j.j} | ${versionKey(j)} | ${j.furthest || "-"} | ${j.lastScreen || "-"} | ${j.last ? j.last[0] + ":" + j.last[1] : "-"} | ${j.seconds} | ${j.batches} | ${j.missing.join(" ") || "0"} |`);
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
 if (arg("--json")) { mkdirSync(dirname(arg("--json")), { recursive: true }); writeFileSync(arg("--json"), JSON.stringify({ journeys, funnel: funnel(journeys) }, null, 1)); }
 process.stdout.write(md);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
 main(process.argv.slice(2)).catch(e => { console.error(String(e && e.message || e)); process.exit(1); });
}
