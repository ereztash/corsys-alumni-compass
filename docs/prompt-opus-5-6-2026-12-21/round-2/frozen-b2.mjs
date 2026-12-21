/*
 * The corrected candidate (B2) alone on the frozen scenarios. A gate before wiring, not a comparison.
 *   node frozen-b2.mjs <release-checkout> run | score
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
const { SCHEMA, prepareText, toItems, userMessage } = await mod("api/_lib/engine.js");
const { inspectText } = await mod("privacy.js");
const { CANDIDATE_SYSTEM } = await import("./candidate-prompt-2.mjs");
const MODEL = "claude-opus-5-6", EFFORT = "low", STOP_USD = 1.3, WIDTH = 8;
const RUN = path.join(HERE, "frozen-b2.json");
const sha = (s) => createHash("sha256").update(s).digest("hex");
const S = JSON.parse(readFileSync(path.join(REL, "docs/release-readiness/scenarios.json"), "utf8"));
const cases = Object.fromEntries([...S.personas.map((p) => (p.id === "p28" ? ["p28_cleaned", inspectText(p.text).cleaned] : [p.id, p.text])), ...S.counterfactuals.filter((c) => c.text).map((c) => [c.id, c.text])]);
const ARMS = { B: CANDIDATE_SYSTEM };
const store = existsSync(RUN) ? JSON.parse(readFileSync(RUN, "utf8")) : { model: MODEL, effort: EFFORT, sha256: { B: sha(CANDIDATE_SYSTEM) }, usd_total: 0, B: {} };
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
const cmd = process.argv[3];
if (cmd === "run") {
  const job = (arm, id) => async () => { if (store[arm][id] && !store[arm][id].error) return; const text = prepareText(cases[id]); const r = await call(MODEL, EFFORT, ARMS[arm], SCHEMA, userMessage(text)); store.usd_total += r.usd; store[arm][id] = { ...r, raw: r.answer, answer: undefined, ...(r.answer ? toItems(r.answer, text) : { route: "error", items: [], reason: "" }) }; };
  const ids = Object.keys(cases);
  // One call per arm first, so the parallel calls read a warm cache .
  await job("B", ids[0])(); save();
  await pool(ids.slice(1).flatMap((id) => [job("B", id)]));
}
if (cmd !== "score") { console.log("errors", ["B"].flatMap((a) => Object.entries(store[a]).filter(([, r]) => r.error).map(([id, r]) => `${a}:${id} ${r.error}`)), "usd", store.usd_total.toFixed(3)); process.exit(0); }

const LIM = { title: 90, deliverable: 140, buyer: 120, pain: 140, loss: 120, metric: 120, context: 60, relation: 220, mechanism: 240, first_test: 240, test_signal: 200 };
const FIXED = "מה השתנה בזכות זה עוד לא מופיע בתיאור, וזה הדבר הראשון לבדוק.";
for (const arm of ["B"]) {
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
  writeFileSync(path.join(REL, "docs/release-readiness/model-run-2026-12-16.json"), JSON.stringify({ recorded: "2026-12-21", how: `frozen-b2.mjs arm ${arm}`, model: MODEL, usd_total: m.usd * n, results: store[arm] }));
  await new Promise((res) => spawn("node", ["scripts/readiness-eval.mjs", "--out", `/tmp/eval-${arm}.json`], { cwd: REL, stdio: "inherit" }).on("close", res));
}
