/*
 * Runs the compass's model step on this machine through the Claude Code CLI, with the same
 * instructions, answer shape and quote check as the deployed route. No API key needed.
 *
 *   node scripts/local-run.mjs cases.json [--effort low|medium|high]
 *
 * cases.json: { "name": "description text", ... }  (invented descriptions only, never a real person's)
 * Writes runs_local/<timestamp>.json and prints the directions per case.
 */
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { MODEL, SCHEMA, SYSTEM, prepareText, toItems, userMessage } from "../api/_lib/engine.js";

const EXE = path.join(os.homedir(), "AppData/Roaming/npm/node_modules/@anthropic-ai/claude-code/bin/claude.exe");
const argv = process.argv.slice(2);
const casesFile = argv[0] && !argv[0].startsWith("--") ? argv[0] : null;
const effortAt = argv.indexOf("--effort");
const effort = effortAt >= 0 ? argv[effortAt + 1] : process.env.COMPASS_EFFORT || "low";
if (!casesFile) {
  console.error("usage: node scripts/local-run.mjs cases.json [--effort low]");
  process.exit(2);
}

const tmp = path.join(os.tmpdir(), "alumni-compass-local");
mkdirSync(tmp, { recursive: true });
const sysFile = path.join(tmp, `sys-${process.pid}.txt`);
const systemAt=argv.indexOf("--system-file");
const chosenSystem=systemAt>=0?readFileSync(argv[systemAt+1],"utf8"):SYSTEM;
writeFileSync(sysFile, chosenSystem, "utf8");

function runCli(user) {
  const args = [
    "-p", "--safe-mode", "--no-session-persistence", "--output-format", "json",
    "--model", MODEL, "--effort", effort, "--system-prompt-file", sysFile,
    "--tools", "", "--json-schema", JSON.stringify(SCHEMA),
  ];
  const started = Date.now();
  return new Promise((resolve) => {
    const child = spawn(EXE, args, { stdio: ["pipe", "pipe", "pipe"], windowsHide: true });
    const out = [];
    const err = [];
    const timer = setTimeout(() => child.kill(), 300_000);
    child.stdout.on("data", (d) => out.push(d));
    child.stderr.on("data", (d) => err.push(d));
    child.on("error", (e) => {
      clearTimeout(timer);
      resolve({ answer: null, seconds: 0, usd: 0, error: String(e).slice(0, 200) });
    });
    child.on("close", () => {
      clearTimeout(timer);
      const raw = Buffer.concat(out).toString("utf8");
      let d = null;
      try {
        d = JSON.parse(raw);
      } catch {}
      let answer = d?.structured_output ?? null;
      if (!answer && typeof d?.result === "string") {
        try {
          answer = JSON.parse(d.result.replace(/^```(?:json)?\s*|\s*```$/g, ""));
        } catch {}
      }
      resolve({
        answer,
        seconds: Math.round((Date.now() - started) / 100) / 10,
        usd: typeof d?.total_cost_usd === "number" ? d.total_cost_usd : 0,
        error: !d || d.is_error ? (d?.result || raw || Buffer.concat(err).toString("utf8")).slice(0, 300) : null,
      });
    });
    child.stdin.end(user, "utf8");
  });
}

const cases = JSON.parse(readFileSync(casesFile, "utf8"));
const runCase=async ([name, raw]) => {
    const text = prepareText(raw);
    if (!text) return { name, error: "too_short" };
    const run = await runCli(userMessage(text));
    const shaped = run.answer ? toItems(run.answer, text) : null;
    return { name, seconds: run.seconds, usd: run.usd, error: run.error, raw: run.answer, ...shaped };
  };
// Sequential mode is optional for bounded comparison. CLI usage is not a verified hard spend cap.
const results=[];
if(argv.includes("--sequential")){for(const entry of Object.entries(cases))results.push(await runCase(entry));}
else results.push(...await Promise.all(Object.entries(cases).map(runCase)));

mkdirSync("runs_local", { recursive: true });
const file = path.join("runs_local", `${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
writeFileSync(file, JSON.stringify({ model: MODEL, effort, systemFile:systemAt>=0?argv[systemAt+1]:"existing", results }, null, 2), "utf8");

let total = 0;
for (const r of results) {
  total += r.usd || 0;
  console.log(`\n===== ${r.name} | ${r.route ?? "-"} | ${r.seconds ?? 0}s | $${(r.usd || 0).toFixed(4)}${r.error ? ` | ERROR ${r.error}` : ""}`);
  if (r.counts) console.log(`returned=${r.counts.returned} kept=${r.counts.kept} dropped=${r.counts.dropped} quotes_dropped=${r.counts.quotes_dropped}`);
  if (r.reason) console.log(`reason: ${r.reason}`);
  for (const it of r.items || []) {
    console.log(`- ${it.title}\n  offer: ${it.deliverable}\n  buyer: ${it.buyer}\n  loss: ${it.loss}\n  quote: ${it.span}`);
  }
}
console.log(`\ntotal $${total.toFixed(4)}  saved ${file}`);
