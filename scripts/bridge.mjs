/*
 * Keeps the two sides of the connection page together after a visitor wrote to Erez.
 * Runs only on this machine. The people file holds names, so it must live outside this public repository.
 *
 *   node scripts/bridge.mjs add --name "<who sent it>" < message.txt     a WhatsApp message from connect.html
 *   node scripts/bridge.mjs match <id>                                   the same engine as the page, on everybody in the file
 *   node scripts/bridge.mjs ask <pair>                                   what to ask each side, without the other's name
 *   node scripts/bridge.mjs say <pair> <id> yes|no ["their words"]       what that side answered
 *   node scripts/bridge.mjs intro <pair>                                 the introduction, only after two yeses
 *   node scripts/bridge.mjs result <pair> met|worked|no ["what came of it"]
 *   node scripts/bridge.mjs remove <id>                                  a person asked to leave the list
 *   node scripts/bridge.mjs export                                       the no-names list for COMPASS_DIRECTORY
 *   node scripts/bridge.mjs status
 *
 * The file: --file <path> or COMPASS_BRIDGE_FILE.
 */
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { MODEL } from "../api/_lib/engine.js";
import { SCHEMA, SYSTEM, cleanDirectory, prepareSide, toConnection, userMessage } from "../api/_lib/connect-engine.js";
import { readMessage } from "../connect-message.js";

const REPO = path.resolve(fileURLToPath(new URL("../", import.meta.url)));
/** Vercel allows 64 KB for all environment values of a deployment together. */
export const MAX_EXPORT_BYTES = 48_000;
const today = () => new Date().toISOString().slice(0, 10);
const strip = (s) => String(s || "").replace(/[.\s]+$/, "");

export const emptyBook = () => ({ people: [], pairs: [] });
export const outsideRepo = (file) => {
  const rel = path.relative(REPO, path.resolve(file));
  return rel.startsWith("..") || path.isAbsolute(rel);
};
const nextId = (list, prefix) => `${prefix}${String(1 + Math.max(0, ...list.filter((x) => x.id.startsWith(prefix)).map((x) => Number(x.id.slice(prefix.length)) || 0))).padStart(3, "0")}`;
const person = (book, id) => {
  const x = book.people.find((q) => q.id === id);
  if (!x) throw Error(`no such person: ${id}`);
  return x;
};
const pairOf = (book, id) => {
  const x = book.pairs.find((q) => q.id === id);
  if (!x) throw Error(`no such pair: ${id}`);
  return x;
};

/** A message from the page becomes one person. Without the consent line, nothing about them may be shown. */
export function addPerson(book, raw, name, date = today()) {
  const m = readMessage(raw);
  if (!m) throw Error("this is not a message from the connection page");
  if (!name?.trim()) throw Error("--name is needed: who sent the message");
  const p = { id: nextId(book.people, m.side === "need" ? "n" : "p"), kind: m.side, name: name.trim(), consent: m.consent, date };
  if (m.side === "need") Object.assign(p, { words: m.text, request: m.line });
  else Object.assign(p, { solves: m.text, did: m.did, not: m.not, offer: m.line });
  book.people.push(p);
  // The visitor already chose somebody on the page: that is this side's yes, and the other side is asked next.
  const other = m.pick && book.people.find((x) => x.id === m.pick && x.kind !== m.side);
  const pair = other ? addPair(book, p, other, {}) : null;
  if (pair) pair.said[p.id] = { yes: m.consent, words: "", date };
  return { person: p, pair, missing: m.pick && !other ? m.pick : "" };
}
export function addPair(book, a, b, found) {
  const [need, offer] = a.kind === "need" ? [a, b] : [b, a];
  const old = book.pairs.find((x) => x.need === need.id && x.offer === offer.id);
  if (old) return Object.assign(old, Object.keys(found).length ? { found } : {});
  const pair = { id: nextId(book.pairs, "c"), need: need.id, offer: offer.id, found, said: {}, date: today() };
  book.pairs.push(pair);
  return pair;
}
/** Everybody except the person themselves and pairs that already ended with a no. Private use, so consent is not required here. */
export function directoryFor(book, p) {
  const closed = new Set(book.pairs.filter((x) => Object.values(x.said).some((s) => !s.yes) || x.result).flatMap((x) => (x.need === p.id ? [x.offer] : x.offer === p.id ? [x.need] : [])));
  return cleanDirectory(book.people.filter((x) => x.id !== p.id && x.name !== p.name && !closed.has(x.id)).map((x) => ({ ...x, consent: true })));
}
export const sideOf = (p) => prepareSide(p.kind === "need" ? { side: "need", text: p.words } : { side: "offer", text: p.solves, did: p.did, not: p.not });

/** The page puts the deciding question to the side that did not search, so a search from the offer asks the one who needs help. */
const fromOffer = (c) => c.found?.from === "offer";
/** One text often holds several troubles. A match found from the offer is about its quote, not about the request written for another trouble. */
const taskOf = (c, need) => (fromOffer(c) ? "" : strip(need.request || ""));

/** One message for each side that has not answered. It quotes the other person only when they agreed to be quoted. */
export function askTexts(book, id) {
  const c = pairOf(book, id), need = person(book, c.need), offer = person(book, c.offer), out = [];
  const theirs = (x, words) => (x.consent ? `«${strip(words)}»` : "");
  const task = taskOf(c, need), ask = c.found?.ask || "";
  if (!c.said[offer.id])
    out.push({
      to: offer.name, id: offer.id,
      text: ["מישהו כתב לי משהו שאולי מתאים לך.", theirs(need, c.found?.need || need.words), ...(need.consent && task ? [`מה שהוא מבקש: ${task}.`] : []), (!fromOffer(c) && ask) || "למי כבר עשית דבר כזה, ומה יצא מזה?", "אם זה מתאים, לחבר ביניכם?"].filter(Boolean).join("\n"),
    });
  if (!c.said[need.id])
    out.push({
      to: need.name, id: need.id,
      text: ["חשבתי על מישהו שאולי יכול לעזור במה שסיפרת.", theirs(offer, c.found?.helper || offer.did || offer.solves), fromOffer(c) ? ask : "", "לחבר ביניכם? אם כן, אשאל גם אותו, ורק אז אעביר שמות."].filter(Boolean).join("\n"),
    });
  return out;
}
export function say(book, id, who, yes, words = "") {
  const c = pairOf(book, id);
  if (![c.need, c.offer].includes(who)) throw Error(`${who} is not in ${id}`);
  c.said[who] = { yes, words, date: today() };
  return c;
}
export const agreed = (c) => c.said[c.need]?.yes === true && c.said[c.offer]?.yes === true;
export function introText(book, id) {
  const c = pairOf(book, id), need = person(book, c.need), offer = person(book, c.offer);
  if (!agreed(c)) throw Error("no introduction yet: both sides have to say yes first");
  const task = taskOf(c, need) || (need.consent && c.found?.need ? `«${strip(c.found.need)}»` : ""), did = strip(c.said[offer.id].words || (offer.consent ? offer.did : "") || "");
  return [`${need.name}, ${offer.name}, שניכם אמרתם כן, אז הנה.`, ...(task ? [`${need.name}: ${task}.`] : []), ...(did ? [`${offer.name}: ${did}.`] : []), "כדאי להתחיל משיחה של רבע שעה על המקרה האחרון. אשמח לשמוע אחר כך מה יצא."].join("\n");
}
/** Only people who agreed, and only the fields the page needs. The name stays in the file. */
export function exportDirectory(book) {
  const list = cleanDirectory(book.people);
  const names = book.people.flatMap((x) => [x.name, ...x.name.split(/\s+/)]).filter((x) => x.length > 2);
  const clean = [], held = [];
  for (const e of list) {
    const words = Object.entries(e).filter(([k]) => !["id", "kind"].includes(k)).map(([, v]) => v).join("\n");
    // A name inside somebody's own sentence would give them away.
    (names.some((n) => new RegExp(`(?<!\\p{L})${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?!\\p{L})`, "u").test(words)) ? held : clean).push({ ...e, consent: true });
  }
  const json = JSON.stringify(clean);
  return { json, count: clean.length, held: held.map((x) => x.id), bytes: new TextEncoder().encode(json).length };
}
export function statusLines(book) {
  const n = (f) => book.people.filter(f).length, out = [];
  out.push(`צרכים: ${n((x) => x.kind === "need")} · עוזרים: ${n((x) => x.kind === "offer")} · אישרו להראות את המילים: ${n((x) => x.consent)}`);
  for (const c of book.pairs) {
    const who = (id) => `${person(book, id).name} (${c.said[id] ? (c.said[id].yes ? "כן" : "לא") : "עוד לא נשאל/ה"})`;
    out.push(`${c.id}: ${who(c.need)} ← ${who(c.offer)}${c.result ? ` · ${c.result.what} ${c.result.words}` : agreed(c) ? " · אפשר לחבר" : ""}`);
  }
  return out;
}

/** Runs the page's instructions through the Claude Code CLI, so no key is needed here. */
function askModel(input, directory) {
  const dir = mkdtempSync(path.join(os.tmpdir(), "compass-bridge-"));
  const sys = path.join(dir, "system.txt");
  writeFileSync(sys, SYSTEM[input.side], "utf8");
  const exe = path.join(os.homedir(), "AppData/Roaming/npm/node_modules/@anthropic-ai/claude-code/bin/claude.exe");
  const args = ["-p", "--safe-mode", "--no-session-persistence", "--output-format", "json", "--model", MODEL, "--effort", "low", "--system-prompt-file", sys, "--tools", "", "--json-schema", JSON.stringify(SCHEMA)];
  return new Promise((done, fail) => {
    const child = spawn(existsSync(exe) ? exe : "claude", args, { stdio: ["pipe", "pipe", "inherit"], windowsHide: true, cwd: dir });
    const out = [];
    child.stdout.on("data", (d) => out.push(d));
    child.on("error", fail);
    child.on("close", () => {
      rmSync(dir, { recursive: true, force: true });
      try {
        const d = JSON.parse(Buffer.concat(out).toString("utf8"));
        done(d.structured_output ?? JSON.parse(d.result.replace(/^```(?:json)?\s*|\s*```$/g, "")));
      } catch {
        fail(Error("the model did not return a readable answer"));
      }
    });
    child.stdin.end(userMessage(input, directory), "utf8");
  });
}

async function main(argv) {
  const flag = (name) => {
    const i = argv.indexOf(name);
    return i < 0 ? "" : argv.splice(i, 2)[1] || "";
  };
  const file = flag("--file") || process.env.COMPASS_BRIDGE_FILE || "", name = flag("--name");
  const [cmd, ...rest] = argv;
  if (!cmd || !file) throw Error("usage: node scripts/bridge.mjs <command> --file <path outside this repository>");
  if (!outsideRepo(file)) throw Error("the people file holds names, and this repository is public. Keep it outside.");
  const book = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : emptyBook();
  const save = () => {
    writeFileSync(`${file}.tmp`, JSON.stringify(book, null, 1), "utf8");
    renameSync(`${file}.tmp`, file);
  };
  if (cmd === "add") {
    const r = addPerson(book, readFileSync(0, "utf8"), name);
    save();
    console.log(`${r.person.id} ${r.person.name}${r.person.consent ? "" : " · בלי שורת ההסכמה, ולכן לא יוצג לאף אחד"}${r.pair ? ` · ${r.pair.id} נפתח מול ${r.pair.need === r.person.id ? r.pair.offer : r.pair.need}` : ""}${r.missing ? ` · ${r.missing} לא נמצא בקובץ` : ""}`);
  } else if (cmd === "match") {
    const p = person(book, rest[0]), input = sideOf(p), list = directoryFor(book, p);
    if (!input) throw Error("too little text to match");
    const r = toConnection(await askModel(input, list), input, list);
    if (r.route !== "ok") return console.log(r.route === "thin" ? `צריך עוד פרט: ${r.question}` : r.route);
    if (p.kind === "need" && !p.request) p.request = r.line;
    if (p.kind === "offer" && !p.offer) p.offer = r.line;
    console.log(`${r.line}\n${r.check}`);
    for (const x of r.people) {
      const c = addPair(book, p, person(book, x.id), { ...x, from: p.kind });
      console.log(`${c.id} · ${x.fit} · ${person(book, x.id).name}: ${x.why}\n   פער: ${x.gap}\n   שאלה: ${x.ask}`);
    }
    if (!r.people.length) console.log(`אף אחד מתוך ${list.filter((e) => e.kind !== p.kind).length} לא מתאים כרגע`);
    save();
  } else if (cmd === "ask") for (const x of askTexts(book, rest[0])) console.log(`--- ${x.to} (${x.id})\n${x.text}\n`);
  else if (cmd === "say") {
    if (!["yes", "no"].includes(rest[2])) throw Error("say <pair> <id> yes|no");
    const c = say(book, rest[0], rest[1], rest[2] === "yes", rest[3]);
    save();
    console.log(agreed(c) ? `שניהם אמרו כן. ${c.id} מוכן לחיבור` : `${c.id} נרשם`);
  } else if (cmd === "intro") console.log(introText(book, rest[0]));
  else if (cmd === "result") {
    if (!["met", "worked", "no"].includes(rest[1])) throw Error("result <pair> met|worked|no");
    pairOf(book, rest[0]).result = { what: rest[1], words: rest[2] || "", date: today() };
    save();
  } else if (cmd === "remove") {
    person(book, rest[0]);
    book.people = book.people.filter((x) => x.id !== rest[0]);
    book.pairs = book.pairs.filter((x) => x.need !== rest[0] && x.offer !== rest[0]);
    save();
    console.log(`${rest[0]} הוסר, עם כל החיבורים שלו`);
  } else if (cmd === "export") {
    const r = exportDirectory(book);
    if (r.bytes > MAX_EXPORT_BYTES) throw Error(`the list is ${r.bytes} bytes, more than ${MAX_EXPORT_BYTES}. Keep fewer people or shorter texts.`);
    console.error(`${r.count} אנשים, ${r.bytes} בתים${r.held.length ? ` · נשארו בחוץ כי שם מופיע במשפט: ${r.held.join(", ")}` : ""}`);
    console.log(r.json);
  } else if (cmd === "status") console.log(statusLines(book).join("\n"));
  else throw Error(`unknown command: ${cmd}`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  main(process.argv.slice(2)).catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
