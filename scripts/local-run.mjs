/*
 * Runs the compass's model step on this machine through the Claude Code CLI, with the same
 * instructions, answer shape and quote check as the deployed route. No API key needed.
 *
 *   node scripts/local-run.mjs cases.json [--effort low|medium|high] [--road | --direction]
 *
 * --road runs the question of the main page (api/_lib/road.js).
 * --direction runs the question of the "I have a direction" route instead (api/_lib/direction.js).
 *
 * cases.json: { "name": "description text", ... }  (invented descriptions only, never a real person's)
 * Writes runs_local/<timestamp>.json and prints the directions per case.
 */
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { MODEL, SCHEMA, SYSTEM, prepareText, toItems, userMessage } from "../api/_lib/engine.js";
import { ROAD_SCHEMA, ROAD_SYSTEM, toRoad } from "../api/_lib/road.js";
import { DIRECTION_SCHEMA, DIRECTION_SYSTEM, toDirection } from "../api/_lib/direction.js";

const EXE = path.join(os.homedir(), "AppData/Roaming/npm/node_modules/@anthropic-ai/claude-code/bin/claude.exe");
const argv = process.argv.slice(2);
const casesFile = argv.find((a) => !a.startsWith("--"));
const direction = argv.includes("--direction");
const road = argv.includes("--road");
const asked = road ? { system: ROAD_SYSTEM, schema: ROAD_SCHEMA, shape: toRoad } : direction ? { system: DIRECTION_SYSTEM, schema: DIRECTION_SCHEMA, shape: toDirection } : { system: SYSTEM, schema: SCHEMA, shape: toItems };
const effortAt = argv.indexOf("--effort");
const effort = effortAt >= 0 ? argv[effortAt + 1] : process.env.COMPASS_EFFORT || "low";
if (!casesFile) {
  console.error("usage: node scripts/local-run.mjs cases.json [--effort low]");
  process.exit(2);
}

const tmp = path.join(os.tmpdir(), "alumni-compass-local");
mkdirSync(tmp, { recursive: true });
const sysFile = path.join(tmp, `sys-${process.pid}.txt`);
writeFileSync(sysFile, asked.system, "utf8");

function runCli(user) {
  const args = [
    "-p", "--safe-mode", "--no-session-persistence", "--output-format", "json",
    "--model", MODEL, "--effort", effort, "--system-prompt-file", sysFile,
    "--tools", "", "--json-schema", JSON.stringify(asked.schema),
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
// Every call is a process of its own, so only a few run together.
const waiting = Object.entries(cases);
const results = [];
await Promise.all(
  Array.from({ length: 3 }, async () => {
    for (let next = waiting.shift(); next; next = waiting.shift()) results.push(await one(next));
  }),
);
results.sort((x, y) => x.name.localeCompare(y.name));

async function one([name, raw]) {
  const text = prepareText(raw);
  if (!text) return { name, error: "too_short" };
  const run = await runCli(userMessage(text));
  const shaped = run.answer ? asked.shape(run.answer, text) : null;
  return { name, seconds: run.seconds, usd: run.usd, error: run.error, raw: run.answer, ...shaped };
}

mkdirSync("runs_local", { recursive: true });
const file = path.join("runs_local", `${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
writeFileSync(file, JSON.stringify({ model: MODEL, effort, results }, null, 2), "utf8");

let total = 0;
for (const r of results) {
  total += r.usd || 0;
  console.log(`\n===== ${r.name} | ${r.route ?? "-"} | ${r.seconds ?? 0}s | $${(r.usd || 0).toFixed(4)}${r.error ? ` | ERROR ${r.error}` : ""}`);
  if (r.counts) console.log(`returned=${r.counts.returned} kept=${r.counts.kept} dropped=${r.counts.dropped} quotes_dropped=${r.counts.quotes_dropped}`);
  if (r.reason) console.log(`reason: ${r.reason}`);
  if (r.ask) console.log(`ask: ${r.ask}`);
  for (const o of r.options || []) {
    console.log(`- [${o.basis}] ${o.name} | ${o.gives}\n  quote: ${o.quote}\n  deed: ${o.deed || "-"}\n  skill: ${o.skill || "-"}\n  problem: ${o.told ? "(told) " : ""}${o.problem || "-"}`);
    for (const b of o.buyers) console.log(`    ${b.who} | ${b.moment} | ${b.question} | ${b.assumes || "-"}${b.decides ? " | " + b.decides : ""}`);
  }
  for (const it of r.items || []) {
    console.log(`- ${it.title}\n  offer: ${it.deliverable}\n  buyer: ${it.buyer}\n  loss: ${it.loss}\n  quote: ${it.span}`);
  }
}
console.log(`\ntotal $${total.toFixed(4)}  saved ${file}`);
