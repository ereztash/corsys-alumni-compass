/*
 * The site on this machine with the real server code and a stand-in for the model, for walks and browser tests.
 *   node scripts/road-server.mjs [port] [delay ms]
 * Answers come from test/road-answers.json: recorded answers of the model to invented stories, matched by the start of the
 * story. A story with FAIL in it fails. GET /__calls tells how many times the model was asked.
 */
import { createServer } from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { makeHandler } from "../api/value.js";

const root = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".woff2": "font/woff2", ".svg": "image/svg+xml" };
const HEADERS = Object.fromEntries(JSON.parse(readFileSync(join(root, "vercel.json"), "utf8")).headers[0].headers.map((h) => [h.key, h.value]));

export function startServer({ port = 0, delay = 0, model = null } = {}) {
  const recorded = Object.values(JSON.parse(readFileSync(join(root, "test/road-answers.json"), "utf8")));
  const state = { calls: 0, delay };
  const client = { messages: { create: async ({ messages }) => {
    state.calls += 1;
    await new Promise((r) => setTimeout(r, state.delay));
    const text = messages[0].content;
    if (text.includes("FAIL")) throw new Error("stand-in failure");
    const place = (x) => text.lastIndexOf(JSON.stringify(x.text.slice(0, 40)).slice(1, -1));
    // The same story with a correction or an answer under it has a recorded answer of its own, and so do stories that only end differently.
    const kind = (x) => ["תיקון שלי.", "מה השתנה: "].map((w) => x.includes(w)).join(), fits = (x) => (kind(x.text) === kind(text) ? 1 : 0);
    const whole = (x) => (text.includes(JSON.stringify(x.text).slice(1, -1)) ? x.text.length : 0);
    const hit = recorded.filter((x) => place(x) >= 0).sort((x, y) => place(x) - place(y) || fits(x) - fits(y) || whole(x) - whole(y)).at(-1);
    const answer = hit ? hit.answer : { route: "ask", aim: "clients", ask: "למי עזרתם, ומה עשיתם בשבילו?", options: [] };
    // A small pretend cost, so that a long run of tests stays under the real limit of a day.
    return { stop_reason: "end_turn", usage: { input_tokens: 200, output_tokens: 90 }, content: [{ type: "text", text: JSON.stringify(answer) }] };
  } } };
  // With a model given (scripts/road-live.mjs), the stand-in steps aside and every story is a real call.
  const handle = makeHandler({ client: model ? { messages: { create: async (asked) => { state.calls += 1; return model(asked); } } } : client, env: {}, requireConsent: true });
  const server = createServer(async (req, res) => {
    const path = new URL(req.url, "http://localhost").pathname;
    if (path === "/__calls") { res.end(String(state.calls)); return; }
    if (path === "/api/value") {
      const chunks = []; for await (const c of req) chunks.push(c);
      const answer = await handle(new Request("http://" + req.headers.host + path, { method: "POST", headers: { ...req.headers, "x-forwarded-for": "test-" + state.calls }, body: Buffer.concat(chunks) }));
      if (res.destroyed) return;
      res.writeHead(answer.status, { "content-type": "application/json" }); res.end(await answer.text()); return;
    }
    const file = resolve(root, "." + (path === "/" ? "/index.html" : path));
    if (!file.startsWith(resolve(root) + sep) || !existsSync(file) || !statSync(file).isFile()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { ...HEADERS, "content-type": TYPES[extname(file)] || "application/octet-stream", "cache-control": "no-store" }); res.end(readFileSync(file));
  });
  return new Promise((done) => server.listen(port, "127.0.0.1", () => done({ server, state, url: "http://127.0.0.1:" + server.address().port + "/" })));
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) console.log((await startServer({ port: Number(process.argv[2]) || 4322, delay: Number(process.argv[3]) || 1500 })).url);
