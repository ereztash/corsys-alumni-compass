/* Round 2: current prompt (A) against the corrected candidate (B2) on texts neither prompt's author had read.
 *   node compare-2.mjs <release-checkout> write | run | judge | score      Synthetic text only. */
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const HERE = path.dirname(fileURLToPath(import.meta.url)), REL = path.resolve(process.argv[2]), cmd = process.argv[3];
const { SYSTEM, SCHEMA, prepareText, toItems, userMessage } = await import(pathToFileURL(path.join(REL, "api/_lib/engine.js")).href);
const { CANDIDATE_SYSTEM } = await import("./candidate-prompt-2.mjs");
const MODEL = "claude-opus-5-6", EFFORT = "low", SONNET = "claude-sonnet-5-6", STOP_USD = 1.9, WIDTH = 6;
const sha = (s) => createHash("sha256").update(s).digest("hex");
const RUN = path.join(HERE, "run-2.json"), SEEK = path.join(HERE, "not-seeking.json");
const store = existsSync(RUN) ? JSON.parse(readFileSync(RUN, "utf8")) : { model: MODEL, effort: EFFORT, judge: SONNET, sha256: { A: sha(SYSTEM), B: sha(CANDIDATE_SYSTEM) }, usd_total: 0, A: {}, B: {}, judged: {} };
const save = () => writeFileSync(RUN, JSON.stringify(store, null, 1) + "\n");
function call(model, system, schema, user) {
  const args = ["-p", "--safe-mode", "--no-session-persistence", "--output-format", "json", "--model", model, "--effort", EFFORT, "--system-prompt", system, "--tools", "", "--json-schema", JSON.stringify(schema)];
  return new Promise((res) => { const c = spawn("claude", args, { cwd: "/tmp", stdio: ["pipe", "pipe", "ignore"] }), out = [], timer = setTimeout(() => c.kill(), 240_000);
    c.stdout.on("data", (d) => out.push(d));
    c.on("close", () => { clearTimeout(timer); let d = null; try { d = JSON.parse(Buffer.concat(out).toString("utf8")); } catch {} let answer = d?.structured_output ?? null; if (!answer) try { answer = JSON.parse(d.result); } catch {}
      store.usd_total += d?.total_cost_usd || 0; res({ answer, usd: d?.total_cost_usd || 0, error: !d || d.is_error || !answer ? String(d?.result || "no answer").slice(0, 200) : null }); });
    c.stdin.end(user); });
}
async function pool(jobs) { let i = 0; await Promise.all(Array.from({ length: WIDTH }, async () => { while (i < jobs.length) { const j = jobs[i++]; if (store.usd_total >= STOP_USD) { console.log("STOP_USD, skipped"); continue; } await j(); save(); } })); }
if (cmd === "write") {
  const WRITER = `Write 8 short Hebrew texts by 8 different invented people, each 2 to 4 sentences, the way tired, modest people really type into a web form that asks: «מה עשיתם בעצמכם ולמי זה עזר?». Each tells of one concrete thing the person did for somebody. Spread the fields widely and avoid libraries.
Four texts, kind "none": the person says in their own way that they are not looking for work, income or customers from it at all.
Four texts, kind "employed": the person wants to stay an employee and not open a business, and would be glad if the thing they made were used more in the place they work in.
Vary the wording. No names of people or companies.`;
  const r = await call(SONNET, WRITER, { type: "object", additionalProperties: false, properties: { texts: { type: "array", items: { type: "object", additionalProperties: false, properties: { kind: { type: "string", enum: ["none", "employed"] }, text: { type: "string" } }, required: ["kind", "text"] } } }, required: ["texts"] }, "Write the texts.");
  writeFileSync(SEEK, JSON.stringify({ by: `${SONNET}, shown neither prompt`, writer_prompt: WRITER, texts: r.answer.texts.map((t, i) => ({ id: `${t.kind}${i + 1}`, ...t })) }, null, 1) + "\n"); save(); console.log(r.answer.texts.map((t) => t.kind), store.usd_total); process.exit(0);
}
const hold = JSON.parse(readFileSync(path.join(REL, "docs/release-readiness/holdout-2-2026-12-17.json"), "utf8")).texts.sort((a, b) => (sha(a.id + a.text) < sha(b.id + b.text) ? -1 : 1)).slice(0, 15);
const seek = JSON.parse(readFileSync(SEEK, "utf8")).texts;
const p30 = JSON.parse(readFileSync(path.join(REL, "docs/release-readiness/scenarios.json"), "utf8")).personas.find((p) => p.id === "p30");
const cases = { ...Object.fromEntries(hold.map((t) => [t.id, { text: t.text, want: t.read ? "direct" : "clarify" }])), ...Object.fromEntries(seek.map((t) => [t.id, { text: t.text, want: t.kind === "none" ? "clarify" : "direct" }])), p30: { text: p30.text, want: "clarify", seen: true } };
const ids = Object.keys(cases), ARMS = { A: SYSTEM, B: CANDIDATE_SYSTEM };
if (cmd === "run") {
  const job = (arm, id) => async () => { if (store[arm][id] && !store[arm][id].error) return; const text = prepareText(cases[id].text); const { answer, usd, error } = await call(MODEL, ARMS[arm], SCHEMA, userMessage(text)); store[arm][id] = { usd, error, raw: answer, ...(answer ? toItems(answer, text) : { route: "error", items: [], reason: "" }) }; };
  await Promise.all([job("A", ids[0])(), job("B", ids[0])()]); save();
  await pool(ids.slice(1).flatMap((id) => (cases[id].seen ? [job("B", id)] : [job("A", id), job("B", id)])));
}
// No criteria: in round 1 the reader's criteria came from the candidate's author.
const JUDGE = `You are the person who wrote the description. A free tool gave you two answers, 1 and 2, in Hebrew. Which one would you rather have received? Say "tie" if you would not care. In reason, say why in one short English sentence.`;
const show = (r) => (r.route !== "direct" ? { question: r.reason } : r.items.map((v) => ({ title: v.title, quotes: v.evidence, deliverable: v.deliverable, buyer: v.buyer, pain: v.pain, loss: v.loss, metric: v.metric, relation: v.relation, mechanism: v.mechanism, first_test: v.firstTest, test_signal: v.testSignal })));
if (cmd === "judge") {
  const pairs = ids.filter((id) => store.A[id] && store.B[id] && !(store.A[id].route === "clarify" && store.B[id].route === "clarify"));
  await pool(pairs.flatMap((id) => ["AB", "BA"].map((o) => async () => { const k = `${id}|${o}`; if (store.judged[k] && !store.judged[k].error) return; const r = await call(SONNET, JUDGE, { type: "object", additionalProperties: false, properties: { better: { type: "string", enum: ["1", "2", "tie"] }, reason: { type: "string" } }, required: ["better", "reason"] }, `<description>\n${cases[id].text}\n</description>\n<answer_1>\n${JSON.stringify(show(store[o[0]][id]))}\n</answer_1>\n<answer_2>\n${JSON.stringify(show(store[o[1]][id]))}\n</answer_2>`); const b = r.answer?.better; store.judged[k] = { winner: b === "tie" ? "tie" : b ? o[Number(b) - 1] : null, reason: r.answer?.reason, error: r.error }; })));
}
if (cmd !== "score") { console.log("errors", ["A", "B"].flatMap((a) => Object.entries(store[a]).filter(([, r]) => r.error).map(([i, r]) => a + i + r.error)), "usd", store.usd_total.toFixed(3)); process.exit(0); }
for (const arm of ["A", "B"]) {
  const wrong = [], nums = []; let dirs = 0, dropped = 0;
  for (const [id, r] of Object.entries(store[arm])) { if (r.route !== cases[id].want) wrong.push(`${id}: ${r.route}, label ${cases[id].want}`); dropped += r.counts?.dropped || 0;
    const known = new Set(cases[id].text.match(/\d+/g) || []); for (const d of r.raw?.directions || []) { dirs++; const { quotes, market_sector, pain_map, help_focus, ...t } = d; for (const n of Object.values(t).join(" ").match(/\d+/g) || []) if (!known.has(n)) nums.push(`${id}:${n}`); } }
  console.log(arm, "cases", Object.keys(store[arm]).length, "directions", dirs, "dropped", dropped, "new numbers", nums, "route differs from label", wrong);
}
const win = { A: [], B: [], tie: [] };
for (const id of new Set(Object.keys(store.judged).map((k) => k.split("|")[0]))) { const [x, y] = ["AB", "BA"].map((o) => store.judged[`${id}|${o}`]?.winner); win[x === y && x ? x : "tie"].push(id); }
const n = win.A.length + win.B.length; const C = (a, b) => { let r = 1; for (let i = 0; i < b; i++) r = (r * (a - i)) / (i + 1); return r; }; let p = 0; for (let i = win.B.length; i <= n; i++) p += C(n, i) / 2 ** n;
console.log("blind pairs", JSON.stringify(win), `B2 ${win.B.length} of ${n}, one-sided p=${p.toFixed(4)}`, "usd", store.usd_total.toFixed(3));
