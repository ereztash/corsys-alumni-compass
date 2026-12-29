// Test-only server: serves a copy of the site with the same headers as vercel.json, and routes
// POST /api/event to the real handler with a folder in place of the private Blob store.
//   node scripts/measure-local-server.mjs --root <site folder> [--store <folder>] [--version <sha>]
// Prints "READY <port>". Not deployed (.vercelignore excludes scripts/).
import { createServer } from "node:http";
import { readFileSync, existsSync, statSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve, extname, sep, dirname, join } from "node:path";
import { pathToFileURL } from "node:url";

const argv = process.argv.slice(2);
const arg = n => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : undefined; };
const root = resolve(arg("--root") || ".");
const store = arg("--store") ? resolve(arg("--store")) : null;
const version = arg("--version") || "local00";
const config = JSON.parse(readFileSync(new URL("../vercel.json", import.meta.url), "utf8"));
const siteHeaders = Object.fromEntries(config.headers.find(h => h.source === "/(.*)").headers.map(h => [h.key, h.value]));
const mime = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".woff2": "font/woff2", ".json": "application/json", ".svg": "image/svg+xml" };

let eventHandler = null;
if (store && existsSync(join(root, "api", "event.js"))) {
 const mod = await import(pathToFileURL(join(root, "api", "event.js")).href);
 eventHandler = mod.makeHandler({
  env: { COMPASS_MEASURE: "1", VERCEL_ENV: "preview", VERCEL_GIT_COMMIT_SHA: version, VERCEL_GIT_COMMIT_REF: "local" },
  put: async (path, body) => {
   const p = join(store, path);
   if (existsSync(p)) throw new Error("blob already exists");
   mkdirSync(dirname(p), { recursive: true });
   writeFileSync(p, body);
  },
 });
}

const server = createServer(async (req, res) => {
 try {
  const url = new URL(req.url, "http://localhost");
  if (url.pathname.startsWith("/api/")) {
   const chunks = [];
   for await (const c of req) chunks.push(c);
   if (url.pathname === "/api/event" && req.method === "POST" && eventHandler) {
    const request = new Request("http://" + req.headers.host + url.pathname, { method: "POST", headers: req.headers, body: Buffer.concat(chunks) });
    const r = await eventHandler(request);
    res.writeHead(r.status, { "cache-control": "no-store", "x-measure": r.headers.get("x-measure") || "" }).end();
    return;
   }
   if (url.pathname === "/api/value") { res.writeHead(503, { "content-type": "application/json", "cache-control": "no-store" }).end('{"error":"local_only"}'); return; }
   res.writeHead(404, { "cache-control": "no-store" }).end();
   return;
  }
  const path = resolve(root, "." + url.pathname.replace(/\/$/, "/classic.html"));
  if (!path.startsWith(root + sep) || !existsSync(path) || !statSync(path).isFile()) { res.writeHead(404).end(); return; }
  res.writeHead(200, { ...siteHeaders, "content-type": mime[extname(path)] || "application/octet-stream" }).end(readFileSync(path));
 } catch {
  res.writeHead(500).end();
 }
});
server.listen(Number(arg("--port") || 0), "127.0.0.1", () => console.log("READY " + server.address().port));
