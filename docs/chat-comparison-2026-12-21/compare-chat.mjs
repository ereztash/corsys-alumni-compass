/* The short road (pain=1&fast=1&model=1) against a plain chat with the same model, on the same person's text.
 *   node compare-chat.mjs dry | run | judge | score        Synthetic text only. The rule is in README.md, locked before the first call.
 * The compass side is built from recorded answers (round-2/run-2.json, arm B) and the page's own functions, so it costs nothing. */
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const HERE = path.dirname(fileURLToPath(import.meta.url)), REL = path.resolve(HERE, "../.."), cmd = process.argv[2] || "dry";
const load = (f) => import(pathToFileURL(path.join(REL, f)).href), read = (f) => JSON.parse(readFileSync(path.join(REL, f), "utf8"));
const { COPY, ROUTES, topicFor, draftFor, nextCheck } = await load("fast-road.js");
const { painFor } = await load("pain-entry.js");
const CHAT = "claude-opus-5-6", READER = "claude-sonnet-5-6", STOP_USD = 1.2, WIDTH = 6;
const sha = (s) => createHash("sha256").update(s).digest("hex");
const recorded = read("docs/prompt-opus-5-6-2026-12-21/round-2/run-2.json").B;
const texts = read("docs/release-readiness/holdout-2-2026-12-17.json").texts;
// Every holdout text that has a recorded direction. Texts where the compass asks for more are left out, and counted in the README.
const cases = texts.filter((t) => recorded[t.id]?.route === "direct" && recorded[t.id].items.length).map((t) => ({ id: t.id, text: t.text, items: recorded[t.id].items })).sort((a, b) => (a.id < b.id ? -1 : 1));
const PAIN = painFor("offer").label;
const chatMessage = (c) => `${PAIN}. ${c.text}\nמה אני יכול להציע מתוך זה, ולמי כדאי לי לפנות קודם?`;
/** The words of the three screens, in order: the directions, whom to write to (the three ways that have a draft), one next check. */
function compass(c) {
  const v = c.items[0], out = [COPY.directionsTitle];
  for (const x of c.items) out.push(`${x.title}\nמה הלקוח יקבל: ${x.deliverable}\n«${x.span}»`);
  out.push(COPY.personTitle, `הכיוון: ${v.title}`);
  for (const r of ROUTES.filter((r) => r.draft)) out.push(`${r.label}\nהצעד: ${r.step} ${r.reason}\nטיוטה: ${draftFor(r.id, topicFor(v))}`);
  const n = nextCheck({}); out.push(`${COPY.nextTitle}\n${COPY.todo}: ${n.todo}\n${COPY.proof}: ${n.proof}`);
  return out.join("\n\n");
}
const READER_PROMPT = `You are the person who wrote the description. Two free tools answered you in Hebrew, 1 and 2. You have ten minutes today. After reading which one are you more likely to send one message, today, to one real person you know? Say "tie" if it makes no difference. In reason, say why in one short English sentence.`;
const VERDICT = { type: "object", additionalProperties: false, properties: { better: { type: "string", enum: ["1", "2", "tie"] }, reason: { type: "string" } }, required: ["better", "reason"] };
const LOCK = sha(JSON.stringify({ CHAT, READER, READER_PROMPT, VERDICT, cases: cases.map((c) => [c.id, chatMessage(c), compass(c)]) }));
const words = (t) => (t.match(/[\p{L}\p{N}]+/gu) || []).length;
const RUN = path.join(HERE, "run.json");
const store = existsSync(RUN) ? JSON.parse(readFileSync(RUN, "utf8")) : { lock: LOCK, usd_total: 0, chat: {}, judged: {} };
if (store.lock !== LOCK) throw Error("the inputs changed after the first call");
const save = () => writeFileSync(RUN, JSON.stringify(store, null, 1) + "\n");
function call(model, effort, system, user, schema) {
  const args = ["-p", "--safe-mode", "--no-session-persistence", "--output-format", "json", "--model", model, "--effort", effort, "--system-prompt", system, "--tools", "", ...(schema ? ["--json-schema", JSON.stringify(schema)] : [])];
  return new Promise((res) => { const c = spawn("claude", args, { cwd: "/tmp", stdio: ["pipe", "pipe", "ignore"] }), out = [], timer = setTimeout(() => c.kill(), 240_000);
    c.stdout.on("data", (d) => out.push(d));
    c.on("close", () => { clearTimeout(timer); let d = null; try { d = JSON.parse(Buffer.concat(out).toString("utf8")); } catch {} let answer = schema ? d?.structured_output ?? null : d?.result || null; if (schema && !answer) try { answer = JSON.parse(d.result); } catch {}
      store.usd_total += d?.total_cost_usd || 0; res({ answer, error: !d || d.is_error || !answer ? String(d?.result || "no answer").slice(0, 200) : null }); });
    c.stdin.end(user); });
}
async function pool(jobs) { let i = 0; await Promise.all(Array.from({ length: WIDTH }, async () => { while (i < jobs.length) { const j = jobs[i++]; if (store.usd_total >= STOP_USD) { console.log("STOP_USD, skipped"); continue; } await j(); save(); } })); }
if (cmd === "dry") { console.log("cases", cases.length, cases.map((c) => c.id).join(" "), "\nlock", LOCK, "\ncompass words", cases.map((c) => words(compass(c))).join(" ")); if (process.argv[3]) { const c = cases.find((c) => c.id === process.argv[3]); console.log("\n" + chatMessage(c) + "\n\n----\n" + compass(c)); } }
if (cmd === "run") await pool(cases.map((c) => async () => { if (store.chat[c.id] && !store.chat[c.id].error) return; store.chat[c.id] = await call(CHAT, "medium", "You are Claude, a helpful assistant.", chatMessage(c)); }));
if (cmd === "judge") await pool(cases.filter((c) => store.chat[c.id]?.answer).flatMap((c) => ["CX", "XC"].map((o) => async () => { const k = `${c.id}|${o}`; if (store.judged[k] && !store.judged[k].error) return; const side = { C: compass(c), X: store.chat[c.id].answer };
  const r = await call(READER, "low", READER_PROMPT, `<description>\n${c.text}\n</description>\n<answer_1>\n${side[o[0]]}\n</answer_1>\n<answer_2>\n${side[o[1]]}\n</answer_2>`, VERDICT); const b = r.answer?.better; store.judged[k] = { winner: b === "tie" ? "tie" : b ? o[Number(b) - 1] : null, reason: r.answer?.reason, error: r.error }; })));
if (cmd === "run" || cmd === "judge") console.log("errors", [...Object.entries(store.chat), ...Object.entries(store.judged)].filter(([, r]) => r.error).map(([k, r]) => k + " " + r.error), "usd", store.usd_total.toFixed(3));
if (cmd === "score") {
  const win = { C: [], X: [], tie: [] };
  for (const c of cases) { const [a, b] = ["CX", "XC"].map((o) => store.judged[`${c.id}|${o}`]?.winner); win[a && a === b ? a : "tie"].push(c.id); }
  const n = win.C.length + win.X.length, C = (a, b) => { let r = 1; for (let i = 0; i < b; i++) r = (r * (a - i)) / (i + 1); return r; }, tail = (k) => { let p = 0; for (let i = k; i <= n; i++) p += C(n, i) / 2 ** n; return p; };
  const fresh = (t, s) => (s.match(/\d+/g) || []).filter((x) => !(t.match(/\d+/g) || []).includes(x)).length;
  console.log("compass", win.C, "chat", win.X, "tie or order-dependent", win.tie, `\nchat better p=${tail(win.X.length).toFixed(4)}  compass better p=${tail(win.C.length).toFixed(4)}`);
  for (const c of cases) console.log(c.id, "words: compass", words(compass(c)), "chat", words(store.chat[c.id]?.answer || ""), "| numbers not in the text: compass", fresh(c.text, compass(c)), "chat", fresh(c.text, store.chat[c.id]?.answer || ""));
}
