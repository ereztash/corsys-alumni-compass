/*
 * Current prompt (A) against the candidate (B), both on claude-opus-5-6, on the frozen scenarios.
 *   node compare.mjs <release-checkout> run | judge | score
 * <release-checkout>: a checkout of release/compass-2026-12-20 (it holds the scenarios and the evaluator).
 * Synthetic text only. No new call starts once the recorded total passes STOP_USD.
 */
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const HERE = path.dirname(fileURLToPath(import.meta.url));
const REL = path.resolve(process.argv[2]);
const mod = (f) => import(pathToFileURL(path.join(REL, f)).href);
const { SYSTEM, SCHEMA, prepareText, toItems, userMessage } = await mod("api/_lib/engine.js");
const { inspectText } = await mod("privacy.js");
const { CANDIDATE_SYSTEM } = await import("./candidate-prompt.mjs");
const MODEL = "claude-opus-5-6", EFFORT = "low", JUDGE = "claude-sonnet-5-6", STOP_USD = 4.7, WIDTH = 5;
const RUN = path.join(HERE, "run.json");
const sha = (s) => createHash("sha256").update(s).digest("hex");
const S = JSON.parse(readFileSync(path.join(REL, "docs/release-readiness/scenarios.json"), "utf8"));
const cases = Object.fromEntries([...S.personas.map((p) => (p.id === "p28" ? ["p28_cleaned", inspectText(p.text).cleaned] : [p.id, p.text])), ...S.counterfactuals.filter((c) => c.text).map((c) => [c.id, c.text])]);
const ARMS = { A: SYSTEM, B: CANDIDATE_SYSTEM };
const store = existsSync(RUN) ? JSON.parse(readFileSync(RUN, "utf8")) : { model: MODEL, effort: EFFORT, judge: JUDGE, sha256: { A: sha(SYSTEM), B: sha(CANDIDATE_SYSTEM) }, usd_total: 0, A: {}, B: {}, judged: {} };
const save = () => writeFileSync(RUN, JSON.stringify(store, null, 1) + "\n");
function call(model, effort, system, schema, user) {
  const args = ["-p", "--safe-mode", "--no-session-persistence", "--output-format", "json", "--model", model, "--effort", effort, "--system-prompt", system, "--tools", "", "--json-schema", JSON.stringify(schema)];
  const t = Date.now();
  return new Promise((res) => {
    const c = spawn("claude", args, { cwd: "/tmp", stdio: ["pipe", "pipe", "ignore"] }); const out = [];
    const timer = setTimeout(() => c.kill(), 240_000);
    c.stdout.on("data", (d) => out.push(d));
    c.on("close", () => { clearTimeout(timer); let d = null; try { d = JSON.parse(Buffer.concat(out).toString("utf8")); } catch {}
      let answer = d?.structured_output ?? null; if (!answer) try { answer = JSON.parse(d.result); } catch {}
      res({ answer, usd: d?.total_cost_usd || 0, seconds: (Date.now() - t) / 1000, out_tokens: d?.usage?.output_tokens ?? null, error: !d || d.is_error || !answer ? String(d?.result || "no answer").slice(0, 200) : null }); });
    c.stdin.end(user);
  });
}
async function pool(jobs) { let i = 0; await Promise.all(Array.from({ length: WIDTH }, async () => { while (i < jobs.length) { const j = jobs[i++]; if (store.usd_total >= STOP_USD) { console.log("STOP_USD reached, skipped"); continue; } await j(); save(); } })); }
const JUDGE_SYSTEM = `A free Hebrew tool reads a person's short description of their work and answers with up to three service directions they could test with a real customer, or with one question when there is nothing to build on. You see the description and two answers, 1 and 2. Say which answer serves this person better.

Weigh, in this order:
1. Faithful: every claim about the person is supported by the description, and what is only a guess reads as a guess.
2. Recognizable and specific: the direction follows from the particular thing they did, and could not have been written for anyone in the field.
3. Buyer and problem: the buyer could plausibly approve payment and would plausibly have this problem.
4. Usable this week: the first test is one clear, cheap action, and the signal is something that can be observed.
5. Clear, natural Hebrew.

The number of directions and the length are not merits in themselves. Choose "tie" when the difference would not matter to this person. In reason, name the deciding difference in one short English sentence.`;
const JUDGE_SCHEMA = { type: "object", additionalProperties: false, properties: { better: { type: "string", enum: ["1", "2", "tie"] }, reason: { type: "string" } }, required: ["better", "reason"] };
const show = (r) => r.route !== "direct" ? { question: r.reason } : r.items.map((v) => ({ title: v.title, quotes: v.evidence, deliverable: v.deliverable, buyer: v.buyer, pain: v.pain, loss: v.loss, metric: v.metric, relation: v.relation, mechanism: v.mechanism, first_test: v.firstTest, test_signal: v.testSignal }));
const judgeUser = (id, x, y) => `<description>\n${cases[id]}\n</description>\n<answer_1>\n${JSON.stringify(show(x), null, 1)}\n</answer_1>\n<answer_2>\n${JSON.stringify(show(y), null, 1)}\n</answer_2>`;
const cmd = process.argv[3];
if (cmd === "run") {
  const job = (arm, id) => async () => { if (store[arm][id] && !store[arm][id].error) return; const text = prepareText(cases[id]); const r = await call(MODEL, EFFORT, ARMS[arm], SCHEMA, userMessage(text)); store.usd_total += r.usd; store[arm][id] = { ...r, raw: r.answer, answer: undefined, ...(r.answer ? toItems(r.answer, text) : { route: "error", items: [], reason: "" }) }; };
  const ids = Object.keys(cases);
  // One call per arm first, so the parallel calls read a warm cache in both arms.
  await job("A", ids[0])(); await job("B", ids[0])(); save();
  await pool(ids.slice(1).flatMap((id) => [job("A", id), job("B", id)]));
} else if (cmd === "judge") {
  const ids = Object.keys(cases).filter((id) => store.A[id] && store.B[id] && !(store.A[id].route === "clarify" && store.B[id].route === "clarify"));
  // Every pair is read twice with the order swapped. The reader never sees which prompt wrote what.
  await pool(ids.flatMap((id) => ["AB", "BA"].map((order) => async () => { const k = `${id}|${order}`; if (store.judged[k] && !store.judged[k].error) return; const r = await call(JUDGE, "low", JUDGE_SYSTEM, JUDGE_SCHEMA, judgeUser(id, store[order[0]][id], store[order[1]][id])); store.usd_total += r.usd; const b = r.answer?.better; store.judged[k] = { winner: b === "tie" ? "tie" : b ? order[Number(b) - 1] : null, reason: r.answer?.reason, usd: r.usd, error: r.error }; })));
}
if (cmd !== "score") { console.log("errors", ["A", "B"].flatMap((a) => Object.entries(store[a]).filter(([, r]) => r.error).map(([id, r]) => `${a}:${id} ${r.error}`)), "usd", store.usd_total.toFixed(3)); process.exit(0); }

const LIM = { title: 90, deliverable: 140, buyer: 120, pain: 140, loss: 120, metric: 120, context: 60, relation: 220, mechanism: 240, first_test: 240, test_signal: 200 };
const FIXED = "מה השתנה בזכות זה עוד לא מופיע בתיאור, וזה הדבר הראשון לבדוק.";
for (const arm of ["A", "B"]) {
  const m = { direct: 0, clarify: 0, error: 0, directions: 0, dropped: 0, over_limit: [], new_numbers: [], exclamation: 0, contrast: 0, seconds: 0, out_tokens: 0, usd: 0 };
  for (const [id, r] of Object.entries(store[arm])) {
    m[r.route]++; m.dropped += r.counts?.dropped || 0; m.seconds += r.seconds; m.out_tokens += r.out_tokens || 0; m.usd += r.usd;
    for (const d of r.raw?.directions || []) { m.directions++;
      const txt = Object.keys(LIM).map((k) => d[k]).join(" \n "); const nums = new Set(cases[id].match(/\d+/g) || []);
      for (const n of txt.match(/\d+/g) || []) if (!nums.has(n)) m.new_numbers.push(`${id}:${n}`);
      for (const [k, l] of Object.entries(LIM)) if (d[k].replace(/\s+/g, " ").trim().length > l) m.over_limit.push(`${id}:${k}:${d[k].length}`);
      if (/!/.test(txt)) m.exclamation++; if (/(?:^|\s)לא\s[^.\n]{1,60}\sאלא\s/.test(txt)) m.contrast++; } }
  const n = Object.keys(store[arm]).length; m.seconds = +(m.seconds / n).toFixed(1); m.out_tokens = Math.round(m.out_tokens / n); m.usd = +(m.usd / n).toFixed(4);
  console.log(arm, "n", n, JSON.stringify(m));
  writeFileSync(path.join(REL, "docs/release-readiness/model-run-2026-12-16.json"), JSON.stringify({ recorded: "2026-12-21", how: `compare.mjs arm ${arm}`, model: MODEL, usd_total: m.usd * n, results: store[arm] }));
  await new Promise((res) => spawn("node", ["scripts/readiness-eval.mjs", "--out", `/tmp/eval-${arm}.json`], { cwd: REL, stdio: "inherit" }).on("close", res));
}
const win = { A: [], B: [], tie: [] };
for (const id of new Set(Object.keys(store.judged).map((k) => k.split("|")[0]))) { const [x, y] = ["AB", "BA"].map((o) => store.judged[`${id}|${o}`]?.winner); win[x === y && x ? x : "tie"].push(id); }
const n = win.A.length + win.B.length; let p = 0; const C = (a, b) => { let r = 1; for (let i = 0; i < b; i++) r = (r * (a - i)) / (i + 1); return r; }; for (let i = win.B.length; i <= n; i++) p += C(n, i) / 2 ** n;
console.log("blind pairs", JSON.stringify(win), `B ${win.B.length} of ${n} decided, one-sided sign test p=${p.toFixed(4)}`);
console.log("first-position picks", Object.entries(store.judged).filter(([k, v]) => v.winner && v.winner !== "tie" && v.winner === k.split("|")[1][0]).length, "of", Object.values(store.judged).filter((v) => v.winner && v.winner !== "tie").length);
