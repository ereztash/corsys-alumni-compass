// Deletes the measured pilot's stored batches from the private Blob store and proves that none are left.
// Run by hand; nothing deletes these records automatically. The date it must run by is COLLECTION.deleteBy.
//   node scripts/measure-delete.mjs --source real|synthetic|all [--dry-run] [--receipt <file.json>] [--env .env.measure.local]
// --dry-run only counts. Without it: list, delete in groups of 100, list again, and exit 1 if anything is left.
// The receipt holds counts and times only, no journey ids. The token is read into memory and never printed.
// Not deployed (.vercelignore excludes scripts/).
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { COLLECTION } from "../measure-codes.js";

export const PREFIXES = Object.freeze({ real: "events/real/", synthetic: "events/synthetic/", all: "events/" });

/** Built from a factory so tests can pass a fake list and del. */
export function makeDeleter({ list, del, wait = ms => new Promise(r => setTimeout(r, ms)) }) {
 async function listAll(prefix) {
  const out = [];
  let cursor;
  do {
   const page = await list({ prefix, cursor, limit: 1000 });
   out.push(...page.blobs.map(b => b.url));
   cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return out;
 }
 return async function run({ source, dryRun = false, now = () => new Date() }) {
  const prefix = PREFIXES[source];
  if (!prefix) throw new Error("--source must be real, synthetic or all");
  const before = await listAll(prefix);
  const receipt = { schema: 1, store: "compass-measure-2026-12-14", source, prefix, deleteBy: COLLECTION.deleteBy, startedAt: now().toISOString(), dryRun, found: before.length };
  if (dryRun) return { ...receipt, deleted: 0, remaining: before.length, finishedAt: now().toISOString() };
  for (let i = 0; i < before.length; i += 100) await del(before.slice(i, i + 100));
  let after = await listAll(prefix);
  if (after.length) { await wait(3000); after = await listAll(prefix); } // one recheck in case the listing lags
  return { ...receipt, deleted: before.length - after.length, remaining: after.length, finishedAt: now().toISOString() };
 };
}

function readToken(file) {
 if (!existsSync(file)) return null;
 for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
  const m = line.match(/^\s*BLOB_READ_WRITE_TOKEN\s*=\s*"?([^"]*)"?\s*$/);
  if (m) return m[1];
 }
 return null;
}

async function main(argv) {
 const arg = name => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : undefined; };
 const envFile = arg("--env") || ".env.measure.local";
 const token = readToken(envFile);
 if (!token) throw new Error("No Blob token in " + envFile + ". Run: vercel env pull " + envFile + " --environment=preview --git-branch=experiment/measured-pilot-2026-12-14");
 const blob = await import("@vercel/blob");
 const run = makeDeleter({ list: o => blob.list({ ...o, token }), del: urls => blob.del(urls, { token }) });
 const receipt = await run({ source: arg("--source"), dryRun: argv.includes("--dry-run") });
 const text = JSON.stringify(receipt, null, 1) + "\n";
 if (arg("--receipt")) { mkdirSync(dirname(arg("--receipt")), { recursive: true }); writeFileSync(arg("--receipt"), text); }
 process.stdout.write(text);
 if (!receipt.dryRun && receipt.remaining > 0) process.exit(1);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
 main(process.argv.slice(2)).catch(e => { console.error(String(e && e.message || e)); process.exit(1); });
}
