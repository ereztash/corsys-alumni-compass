/*
 * The site on this machine with the real server code and the real model, asked through the Claude Code CLI. No API key.
 *   node scripts/road-live.mjs [port]
 * For walking the whole journey of a branch before it is deployed: previews keep the model off, and the stand-in of
 * scripts/road-server.mjs knows only the recorded stories.
 * Every story that is sent here is a real call that costs money, and it goes to the model as on the live site.
 * Invented stories only, never a real person's.
 */
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { startServer } from "./road-server.mjs";

const EXE = path.join(os.homedir(), "AppData/Roaming/npm/node_modules/@anthropic-ai/claude-code/bin/claude.exe");
const tmp = path.join(os.tmpdir(), "alumni-compass-local");
let asked = 0;

/** One call of the server, answered by the CLI in the shape that the server expects from the API. */
export const cliModel = ({ model, system, output_config, messages }) => new Promise((done, fail) => {
  mkdirSync(tmp, { recursive: true });
  const sys = path.join(tmp, `live-${process.pid}-${++asked}.txt`); writeFileSync(sys, system, "utf8");
  const args = ["-p", "--safe-mode", "--no-session-persistence", "--output-format", "json", "--model", model, "--effort", output_config.effort, "--system-prompt-file", sys, "--tools", "", "--json-schema", JSON.stringify(output_config.format.schema)];
  const started = Date.now(), child = spawn(EXE, args, { stdio: ["pipe", "pipe", "pipe"], windowsHide: true }), out = [];
  const timer = setTimeout(() => child.kill(), 120_000);
  child.stdout.on("data", (d) => out.push(d));
  child.on("error", (e) => { clearTimeout(timer); fail(e); });
  child.on("close", () => {
    clearTimeout(timer);
    let d = null; try { d = JSON.parse(Buffer.concat(out).toString("utf8")); } catch {}
    if (!d || d.is_error || !d.structured_output) { fail(new Error("the CLI gave no answer")); return; }
    console.log(`call ${asked}: ${Math.round((Date.now() - started) / 100) / 10}s, $${(d.total_cost_usd || 0).toFixed(4)}`);
    done({ stop_reason: "end_turn", usage: { input_tokens: d.usage?.input_tokens || 0, output_tokens: d.usage?.output_tokens || 0 }, content: [{ type: "text", text: JSON.stringify(d.structured_output) }] });
  });
  child.stdin.end(messages[0].content, "utf8");
});

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const site = await startServer({ port: Number(process.argv[2]) || 4323, model: cliModel });
  console.log(site.url + "  (the real model: every story costs money; invented stories only)");
}
