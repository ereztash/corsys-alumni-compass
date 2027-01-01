import { inspectText } from "./privacy.js";
import { decodeJourney, encodeJourney } from "./resume-link.js";
import { askDay, askFile, plannedAt, sendFile } from "./road-calendar.js";
import * as R from "./road-state.js";

const $ = (id) => document.getElementById(id);
const query = new URLSearchParams(location.search);
// Links made for the earlier version keep opening it.
if (["ux", "aarrr", "measure", "atlas", "bridge", "demo", "gate", "history", "ownership", "remap", "research", "access"].some((k) => query.has(k))) location.replace("/classic.html" + location.search + location.hash);
const MODEL = query.get("model") !== "0";

let S = R.newState(), sending = null, checking = false, view = "story";
/**
 * What is happening with the story that was just sent: "reading", "ask" (one thing is missing) or "none" (no offer came).
 * While there is one, the second step shows it in the place of the offer.
 */
let turn = null;
const PRIVATE = "הורדנו מהטקסט פרט מזהה, כמו מייל או טלפון. בדקו ולחצו שוב.";
const FAIL = {
  rate_limited: "הגעתם למספר הפעמים שאפשר לשלוח ביום אחד. אפשר למלא לבד עכשיו, או לחזור מחר.",
  budget: "Claude לא זמין יותר היום. אפשר למלא לבד עכשיו, או לחזור מחר.",
  not_connected: "Claude לא מחובר בגרסה הזאת. אפשר למלא לבד.",
  local_only: "Claude לא מחובר בגרסה הזאת. אפשר למלא לבד.",
};
/** The same failures when only a correction was sent: nothing is lost, and going on is always possible. */
const KEPT = { today: "אי אפשר לבדוק שוב היום. מה שכתבתם נשמר, ואפשר להמשיך.", other: "לא הגיעה תשובה. מה שכתבתם נשמר, ואפשר לנסות שוב.", none: "לא יצאה מזה הצעה חדשה. הקודמת נשארה.", stopped: "עצרנו. מה שכתבתם נשמר.", private: "בתיקון יש פרט מזהה, כמו מייל או טלפון. הורידו אותו ולחצו שוב." };
const TITLES = { story: "מה אפשר להציע, ולמי", offer: "מה להציע", who: "למי", link: "למי", message: "ההודעה", news: "מה ענו", result: "מה עכשיו", price: "הצעה עם מחיר" };

/* ---------- small helpers ---------- */
function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === false || v === null) continue;
    if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (k in e && !["list", "form"].includes(k)) e[k] = v;
    else e.setAttribute(k, v === true ? "" : v);
  }
  e.append(...kids.flat().filter((x) => x !== null && x !== undefined && x !== false));
  return e;
}
const head = (text, over) => h("h1", { id: "view-h", tabIndex: -1 }, over && h("span", { className: "over" }, over + " "), text.replace(/[.?]$/, ""), h("i", { className: "dot" }, /\?$/.test(text) ? "?" : "."));
const go = (text, onclick, type = "button") => h("button", { type, className: "go", onclick }, text);
const also = (text, onclick) => h("button", { type: "button", className: "also", onclick }, text);
const plain = (text, onclick) => h("button", { type: "button", className: "plain", onclick }, text);
const main = (...b) => h("div", { className: "act main" }, ...b);
/** What a word says in reading, a shape says at a glance. It is never alone: the word is beside it, or is read aloud. */
const SHAPES = {
  yes: "M4 12.5l5.5 5.5L20 6.5", pen: "M4 20l1-4.5L16 4.5l3.5 3.5L8.5 19 4 20z", down: "M12 2v19M4 13l8 8 8-8",
  send: "M22 3L2 10.5l6.5 2.6L20 5 10.8 14.2V21l3.6-4.6 4.4 2.2z",
  person: "M12 12a4.6 4.6 0 1 0 0-9.2 4.6 4.6 0 0 0 0 9.2zm0 2.2c-4.6 0-8.6 2.4-8.6 5.6V22h17.2v-2.2c0-3.2-4-5.6-8.6-5.6z",
  group: "M12 11.8a3.7 3.7 0 1 0 0-7.4 3.7 3.7 0 0 0 0 7.4zm0 1.7c-3.6 0-6.6 2-6.6 4.7V20h13.2v-1.8c0-2.7-3-4.7-6.6-4.7zM4.7 11.3a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zm14.6 0a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM4.4 12.6C2 12.7.4 14 .4 15.9V18h3.3c0-2 .9-3.7 2.4-4.9-.5-.3-1-.5-1.7-.5zm15.2 0c2.4.1 4 1.4 4 3.3V18h-3.3c0-2-.9-3.7-2.4-4.9.5-.3 1-.5 1.7-.5z",
};
function shape(name) {
  const make = (tag, props) => { const e = document.createElementNS("http://www.w3.org/2000/svg", tag); for (const k in props) e.setAttribute(k, props[k]); return e; };
  const s = make("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", focusable: "false", class: "shape is-" + name });
  s.append(make("path", { d: SHAPES[name] }));
  return s;
}
const shaped = (name, button) => { button.prepend(shape(name)); return button; };
/** b.waits() is the place that still waits for the person, if there is one. Pressed too early, the button says what is missing. */
const until = (b, waits) => { b.waits = waits; return b; };
/** The button that goes on is full only when there is where to go. Until then it is an outline, and the empty field stands out. */
function wake() {
  for (const e of document.querySelectorAll(".now")) e.classList.remove("now");
  for (const b of document.querySelectorAll("main .go")) {
    const at = b.waits?.();
    b.classList.toggle("idle", !!at);
    if (at?.matches("textarea,input:not([type=radio])")) at.classList.add("now");
  }
}
for (const e of ["input", "change"]) document.addEventListener(e, wake);
addEventListener("pageshow", wake);
const status = () => h("p", { className: "status", role: "status" });
const error = (id) => h("p", { className: "error", id, role: "alert" });
function field(id, label, { hint, value = "", rows, type = "text", oninput, max = 200, ...rest } = {}) {
  const props = { id, value, oninput: (e) => { e.target.removeAttribute("aria-invalid"); e.target.closest(".field").querySelector(".error")?.replaceChildren(); oninput?.(e.target.value); }, maxLength: type === "text" ? max : undefined, "aria-describedby": hint ? id + "-hint" : undefined, autocomplete: "off", ...rest };
  return h("div", { className: "field" }, h("label", { htmlFor: id }, label), hint && h("p", { className: "hint", id: id + "-hint" }, hint), rows ? h("textarea", { ...props, rows }) : h("input", { ...props, type }));
}
/** One question on a screen is its headline, so here its name is only for whoever listens to the page. */
function rows(name, legend, items, current, onpick, hint) {
  return h("fieldset", { id: name }, h("legend", { className: "sr" }, legend), hint && h("p", { className: "hint" }, hint),
    h("div", { className: "rows" }, items.map(([value, title, ...more]) => h("label", { className: name === "options" ? "row big" : "row" },
      h("input", { type: "radio", name, value, checked: current === value, onchange: () => onpick(value) }), h("span", {}, h("strong", {}, title), more)))));
}
/** Marks the first empty field, explains it right there, and moves to it. */
function complain(box, text, input) {
  box.textContent = text;
  const group = input?.closest("#view .field, #view fieldset");
  if (group?.matches("fieldset")) group.querySelector("legend").after(box); else group?.append(box);
  if (input && input.type !== "radio") input.setAttribute("aria-invalid", "true");
  input?.focus();
  // The explanation too, not only the field: the button at the bottom must not cover it.
  if (group?.matches(".field")) group.scrollIntoView({ block: "nearest" });
}
function save(text, name) { const url = URL.createObjectURL(new Blob([text], { type: "text/calendar;charset=utf-8" })); const a = h("a", { href: url, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000); }
async function copy(text, note, done) {
  try { await navigator.clipboard.writeText(text); note.textContent = done; }
  catch { const t = h("textarea", { value: text, readOnly: true, rows: 3, "aria-label": "טקסט להעתקה" }); note.textContent = "הדפדפן לא נתן להעתיק. סמנו והעתיקו מכאן:"; note.after(t); t.select(); }
}
const backLink = async () => location.origin + "/" + (await encodeJourney(R.toLink(S)));

/* ---------- moving between steps ---------- */
const SCREENS = { offer: offerScreen, who: whoScreen, link: linkScreen, message: messageScreen, price: messageScreen, news: newsScreen, result: resultScreen };
/** "For whom" is two questions, one screen each. A price, and what came back, belong to the message. */
const stepOf = (name) => (R.STEPS.includes(name) ? name : name === "link" ? "who" : "message");
const reach = () => (!turn ? R.reach(S) : turn.kind === "reading" ? 1 : Math.max(1, R.reach(S)));
/** "stay" is for a screen that is filled while it is being looked at: nothing scrolls. */
function show(name, { push = true, focus = true, stay = false } = {}) {
  if (checking && name !== "offer") sending?.abort();
  // That no answer came was already read. The way back leads to what was there before.
  if (turn?.kind === "none" && name !== "offer") turn = null;
  if (name === "story") $("story-status").textContent = turn?.kind === "reading" ? "Claude עדיין קורא את מה ששלחתם." : "";
  view = name;
  const step = stepOf(name);
  $("story").hidden = name !== "story";
  $("view").hidden = name === "story";
  // A screen is one column of work. What stands beside it on a wide screen, or under it, comes after it, and moves nothing in it.
  const parts = name === "story" ? [] : SCREENS[name]().flat().filter(Boolean), beside = parts.filter((x) => x.matches(".side,.gap"));
  $("view").replaceChildren(...(parts.length ? [h("div", { className: "work" }, parts.filter((x) => !beside.includes(x))), ...beside] : []));
  document.title = TITLES[name] + " | מצפן הבוגרים";
  paintSteps(step);
  // Only the name of the step goes into the browser's history. What was written never does.
  if (push && history.state?.view !== name) history.pushState({ view: name }, "", location.pathname + location.search + (S.keep ? location.hash : ""));
  follow();
  if (focus) { if (!stay) scrollTo({ top: 0, behavior: "instant" }); $(name === "story" ? "story-h" : "view-h").focus({ preventScroll: true }); }
}
function paintSteps(step = stepOf(view)) {
  const most = reach(), notes = turn ? {} : { offer: R.offer(S)?.name, who: R.audience(S)?.who };
  for (const b of document.querySelectorAll("#steps button")) {
    const at = R.STEPS.indexOf(b.dataset.step), here = b.dataset.step === step;
    b.disabled = at > most && !here;
    if (here) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
    let small = b.querySelector("small");
    if (notes[b.dataset.step] && !small) b.append((small = h("small")));
    if (small) small.textContent = notes[b.dataset.step] || "";
  }
  paintSketch(); wake();
}
/** Beside the choices, on a wide screen: the message as it stands after each of them. */
const sketchBox = () => h("aside", { className: "side wide", id: "so-far", "aria-labelledby": "so-far-h" }, h("h2", { id: "so-far-h" }, "כך ההודעה נראית עכשיו"), h("div", { className: "paper" }));
function paintSketch() {
  const box = $("so-far"), now = box && R.sketch(S);
  if (!box) return;
  box.hidden = !now;
  if (now) box.querySelector(".paper").replaceChildren(h("p", {}, now.text), ...(now.next ? [h("p", { className: "next" }, now.next)] : []));
}
/** What went out, while reading what came back. */
const sentBox = () => R.message(S) && h("aside", { className: "side wide", "aria-labelledby": "sent-h" }, h("h2", { id: "sent-h" }, "מה שכתבתם להם"), h("div", { className: "paper" }, h("p", {}, R.message(S))));
$("steps").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b && !b.disabled && b.dataset.step !== view) show(b.dataset.step); });
addEventListener("popstate", (e) => {
  if (!e.state && location.hash.startsWith("#c=")) { openLink(); return; }
  const want = e.state?.view || "story", at = R.STEPS.indexOf(stepOf(want));
  show(at > reach() ? "story" : want === "link" && !R.audience(S) ? "who" : want, { push: false });
});
// The fragment of an ordinary link would be taken for a step back, so these two move by themselves.
document.querySelector(".skip-link").addEventListener("click", (e) => { e.preventDefault(); $(view === "story" ? "story-h" : "view-h").focus(); });
$("see-example").addEventListener("click", () => { $("example").scrollIntoView(); $("example-h").focus({ preventScroll: true }); });
$("to-story").addEventListener("click", () => { scrollTo({ top: 0 }); $("story-text").focus({ preventScroll: true }); });
// A refresh would lose what was written, and nothing is stored without being asked to. So the browser asks first.
addEventListener("beforeunload", (e) => { if (!(S.keep && S.fresh) && ($("story-text").value.trim() || R.branch(S))) e.preventDefault(); });
// Someone who asked for a link has it in the address too, and from then on the address follows what they write.
let later = 0;
function follow() {
  S.fresh = false;
  clearTimeout(later);
  if (S.keep) later = setTimeout(async () => { if (R.reach(S) < 3) return; const url = new URL(await backLink()); history.replaceState(history.state, "", location.pathname + location.search + url.hash); S.fresh = true; }, 250);
}
document.addEventListener("input", follow);

/* ---------- 1. the story ---------- */
const WAIT = "זה לוקח בדרך כלל 10 עד 20 שניות.", LATE = "לוקח יותר מהרגיל. אפשר לחכות, או לעצור.", SLOW = 25000;
/** The one place that sends anything. Returns nothing when a newer request took its place. */
async function askClaude(text) {
  sending?.abort();
  const run = (sending = new AbortController());
  let answer = null, fail = "";
  try {
    const res = await fetch("/api/value", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text, consent: true, kind: "road" }), signal: AbortSignal.any ? AbortSignal.any([run.signal, AbortSignal.timeout(58000)]) : run.signal });
    answer = await res.json();
    if (!res.ok) fail = answer?.error || "other";
    // Neither a question nor an offer is no answer. It is said, instead of a screen that waits for ever.
    else if (!(answer?.route === "ask" ? answer.ask : answer?.options?.length)) fail = "other";
  } catch { fail = run.signal.aborted ? "stopped" : "other"; }
  if (sending !== run) return null;
  sending = null;
  return { answer, fail };
}
/** Too short, or a beginning that nobody finished. */
const short = (text) => text.length < 12 || STARTS.includes(text);
/** Forgets what is being read, so an answer that is still on its way changes nothing. */
const drop = () => { turn = null; sending?.abort(); };
function submitStory(event) {
  event?.preventDefault();
  const box = $("story-text"), text = box.value.trim(), { cleaned, findings } = inspectText(text);
  $("story-error").textContent = ""; $("story-status").textContent = ""; box.removeAttribute("aria-invalid");
  if (text.length < 12) { complain($("story-error"), "כתבו משפט אחד לפחות: מה קרה, ומה עשיתם.", box); return; }
  if (STARTS.includes(text)) { complain($("story-error"), "השלימו את המשפט במילים שלכם.", box); return; }
  if (findings.length) { box.value = cleaned; complain($("story-error"), PRIVATE, box); return; }
  find(text);
}
/**
 * From a press to an offer. The next screen opens at once with the person's own words on it, and what comes back fills
 * that same screen. Whoever went back to the story in the meantime stays there, and is told that something came.
 */
async function find(text) {
  S.text = text;
  if (!MODEL) { alone(); return; }
  if (R.known(S, text)) { drop(); R.openBranch(S, text); show("offer"); return; }
  // The same words again: they are being read right now, or a question about them is waiting.
  if (turn?.text === text && turn.kind !== "none") { show("offer"); return; }
  const mine = (turn = { text, kind: "reading" });
  show("offer");
  const slow = setTimeout(() => { mine.late = true; if (turn === mine && view === "offer") { $("view-h").querySelector(".over").textContent = LATE + " "; $("view-late").textContent = LATE; } }, SLOW);
  const came = await askClaude(text);
  clearTimeout(slow);
  if (!came || turn !== mine) return;
  const { answer, fail } = came;
  if (fail) turn = { text, kind: "none", over: "מה שכתבתם נשאר כאן", title: "לא הגיעה תשובה.", line: FAIL[fail] || "אפשר לנסות שוב.", again: !FAIL[fail] };
  else if (answer.route === "ask") turn = lacking(text, answer.ask);
  else { turn = null; S.asks = 0; R.openBranch(S, text, answer); }
  if (view === "offer") { show("offer", { push: false, stay: true }); return; }
  $("story-status").textContent = !turn ? "ההצעה מוכנה. היא בשלב הבא." : turn.kind === "ask" ? "חסר דבר אחד. השאלה בשלב הבא." : turn.title + " " + turn.line;
  if (turn?.kind === "none") turn = null;
  paintSteps();
}
/**
 * Asked once, the model's own question. Asked twice, the page stops looking for a past case and takes an idea instead:
 * whoever finished a course and has helped nobody yet must not hear the same request again and again.
 */
function lacking(text, question) {
  S.asks = (S.asks || 0) + 1;
  if (S.asks > 2) { S.asks = 0; return { text, kind: "none", over: "קראנו את מה שכתבתם", title: "מזה עוד לא מצאנו הצעה.", line: "אפשר להמשיך לבד. מה שכתבתם יופיע גם שם." }; }
  return { text, kind: "ask", first: S.asks === 1, more: "", question: S.asks === 1 ? question : "ואם זה עוד לא קרה: מה הייתם רוצים לעשות בשביל מישהו שאתם מכירים?" };
}
function stop() {
  drop(); show("story", { push: false }); history.replaceState({ view: "story" }, "");
  $("story-status").textContent = "עצרנו. הטקסט נשאר כאן."; $("story-status").scrollIntoView({ block: "nearest" });
}
/** The beginning of a sentence, for whoever does not know where to begin. They finish it. */
const STARTS = [...document.querySelectorAll("#starts button")].map((b) => b.dataset.start);
until($("story-go"), () => (short($("story-text").value.trim()) ? $("story-text") : null));
const begin = (to) => (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const was = to().value.trim();
  to().value = (was && !STARTS.includes(was) ? was + "\n" : "") + b.dataset.start + " ";
  to().dispatchEvent(new Event("input", { bubbles: true }));
  to().focus(); to().setSelectionRange(to().value.length, to().value.length);
};
$("starts").addEventListener("click", begin(() => $("story-text")));
function alone() { drop(); S.text = $("story-text").value.trim(); R.openOwn(S, S.text); show("offer"); }
$("story-form").addEventListener("submit", submitStory);
$("story-alone").addEventListener("click", alone);

/* ---------- 2. what to offer ---------- */
/** The joiner after the three dots keeps the closing quotation mark from falling to a line of its own. */
const cut = (text, most) => (text.length > most ? text.slice(0, most).replace(/\s\S*$/, "").replace(/[\s.,;:!?…]+$/, "") + "…\u2060" : text);
/** The person's own words look like something they said, on every screen that shows them. */
const mine = (text, name = "מה כתבתם") => h("div", { className: "mine", "data-from": "yours" }, h("h2", { className: "sr" }, name), h("p", { className: "said" }, "״" + text + "״"));
/** The second step before there is an offer on it. Everything stands where it will stand in the offer. */
function turnScreen() {
  const now = turn, by = "או לכתוב הצעה לבד, בלי Claude", under = (...b) => h("div", { className: "act" }, ...b);
  const way = (...more) => h("div", { className: "way" }, mine(cut(now.text, 72)), ...more);
  if (now.kind === "reading") {
    const wait = go("Claude קורא…");
    wait.disabled = true;
    return [head("מחפשים מה להציע.", now.late ? LATE : WAIT), way(shape("down"), h("div", { className: "thing blank", "aria-hidden": "true" }, h("i"), h("i"), h("i"), h("i"))), h("p", { className: "sr", role: "status", id: "view-late" }), main(wait, plain("לעצור", stop)), under()];
  }
  if (now.kind === "none") return [head(now.title, now.over), way(), h("p", {}, now.line), main(now.again ? go("לנסות שוב", () => { turn = null; find(now.text); }) : go("לכתוב הצעה לבד", alone)), under(now.again ? plain(by, alone) : plain("לחזור לסיפור", () => show("story")))];
  const err = error("ask-error"), starts = $("starts").cloneNode(true), box = h("textarea", { id: "ask-text", rows: 3, maxLength: 1500, value: now.more, oninput: () => { now.more = box.value; box.removeAttribute("aria-invalid"); err.textContent = ""; } });
  starts.removeAttribute("id"); starts.open = now.first; starts.addEventListener("click", begin(() => box));
  const answer = () => {
    const more = box.value.trim(), { cleaned, findings } = inspectText(more);
    if (!more) { complain(err, "כתבו משפט אחד בתשובה לשאלה.", box); return; }
    if (STARTS.includes(more)) { complain(err, "השלימו את המשפט במילים שלכם.", box); return; }
    if (findings.length) { box.value = now.more = cleaned; complain(err, PRIVATE, box); return; }
    find(($("story-text").value = now.text + "\n" + more));
  };
  return [head("חסר דבר אחד.", "קראנו את מה שכתבתם"), way(), h("div", { className: "field", id: "ask" }, h("label", { htmlFor: "ask-text", id: "ask-label" }, now.question), box), starts, main(until(go("לקבל הצעה והודעה", answer), () => (!box.value.trim() || STARTS.includes(box.value.trim()) ? box : null))), under(plain(by, alone))];
}
const BASIS = { shared: "עשיתם את זה יחד עם אחרים, וכך זה ייכתב בהודעה. בדקו שתוכלו לעשות את זה לבד.", new: "זה רעיון שעוד לא ניסיתם, וכך זה ייכתב בהודעה." }, WRITTEN = ", וכך זה ייכתב בהודעה";
/** Whose change it was decides what is offered, so the page says how it understood that, and the person can object. */
const LED = { other: "כתבתם שמישהו אחר הוביל את השינוי, אז ההצעה היא מה שאתם עשיתם.", undone: "כתבתם שזה לא החזיק. לפני שמציעים לאחרים, כדאי לשאול שם מה קרה." };
/** Where the story says the person stands with those people, and what comes next because of it. Marked ahead of time, and one press takes it off. */
const STANDS = { asked: ["כבר ביקשו ממני את זה", "נכתוב הצעה עם מחיר."], person: ["יש לי למי לכתוב", "נכתוב הודעה עם שאלה אחת."], no_way: ["אין לי דרך להגיע אליהם", "נראה איפה לחפש אותם, ונכתוב שאלה אחת."] };
/** With no way to them, whoever already did it for one person starts from that person. The search stays one press away, on the message. */
const HELPED = "נתחיל ממי שכבר עזרתם לו, ונבקש היכרות.";
/** Every part of the offer says where it came from, in words and not only in the shape of the dot beside it. */
const FROM = { yours: "המילים שלכם", read: "ניסוח של Claude", offered: "הצעה של Claude", guess: "ניחוש של Claude" };
const FIELDS = {
  name: ["איך תקראו לזה בשיחה עם חבר?", "כמה מילים. למשל: טבלת הזמנות למסעדה.", 0, 80],
  deed: ["משפט אחד על מה שכבר עשיתם", "הוא יפתח את ההודעה. עוד לא עשיתם? השאירו ריק.", 2, 260],
  skill: ["", "", 2, 200],
  problem: ["", "", 2, 200],
  gives: ["מה יש ללקוח בסוף?", "דבר שאפשר לראות, או דבר שהלקוח יכול לעשות ולא יכול היה קודם. למשל: יודע איפה העבודה נתקעת ומה מתקנים קודם.", 2, 200],
};
/** With a label of its own, a field stands in the place of a line that was already read, and needs no explanation. */
const offerField = (k, label, hint) => { const [ask, help, rows, max] = FIELDS[k]; return field("o-" + k, label || ask, { value: R.offer(S)[k], hint: label ? hint : help, rows, max, oninput: (v) => { R.editOffer(S, { [k]: v }); paintSteps(); } }); };
/**
 * What they said, an arrow, and what came of it: one look, and one question over it. How it was reached opens on a press.
 * Among several options the chosen row is already the sheet, so only what stands behind it comes under it.
 * One press opens all of it for correction, each line in its place.
 * settled(ways) runs after every drawing. While the lines are open, ways are the two ways to close them.
 */
function wayOf(one, settled) {
  const now = R.branch(S), place = h("div", { className: now.seen ? "way" : "way fresh", tabIndex: -1 });
  now.seen = true;
  const draw = (open = false) => {
    if (place.firstChild) place.classList.remove("fresh");
    const o = R.offer(S), idea = R.isIdea(S), deed = R.origin(S, "deed") === "yours" && R.branch(S).edits[o.id]?.deed || o.quote || o.deed, bare = (t) => t.replace(/[.\s]+$/, "");
    const label = { name: "איך קוראים לזה", deed: idea ? "הרעיון שלכם" : "מה עשיתם", skill: "מה ידעתם לעשות", change: "מה השתנה", problem: idea ? "הבעיה שזה יכול לפתור" : "הבעיה שפתרתם", gives: "מה הלקוח מקבל" };
    if (open) {
      const keys = ["name", "deed", "skill", "problem", "gives"].filter((k) => k === "deed" || o[k]), back = R.hold(S, keys);
      place.replaceChildren(h("ol", { className: "chain open" }, keys.map((k) => h("li", { className: k }, k !== "deed" ? offerField(k, label[k]) : idea ? offerField(k) : offerField(k, label[k], "כך תיפתח ההודעה.")))));
      settled({ save: () => { R.tidy(S); draw(); }, cancel: () => { back(); draw(); } });
      return;
    }
    const item = (key, text) => {
      if (!text) return null;
      const from = R.origin(S, key), own = key === "deed" || from === "yours";
      return h("li", { className: key, "data-from": from }, h("div", { className: "k" }, h("h3", {}, label[key]), h("span", { className: "tag" }, FROM[from])), h("p", { className: own ? "said" : "" }, own ? "״" + bare(text) + "״" : bare(text) + "."));
    };
    const changed = R.change(S), told = changed && h("li", { className: "change", "data-from": "yours" }, h("div", { className: "k" }, h("h3", {}, label.change), h("span", { className: "tag" }, FROM.yours)), h("p", { className: "said" }, "״" + bare(changed.text) + "״"));
    const behind = [one ? null : item("deed", deed), item("skill", o.skill), item("problem", o.problem), told].filter(Boolean);
    const stand = R.stand(S), [stands, search] = STANDS[stand?.kind] || [], next = R.standWay(S) === "past" ? HELPED : search;
    // Whoever they already worked for knows what was done, so the message to them does not tell it.
    const said = BASIS[idea ? "new" : o.basis === "shared" ? "shared" : ""], basis = said && R.scope(S).again ? said.replace(WRITTEN, "") : said, fixed = ["name", "gives"].filter((k) => R.origin(S, k) === "yours" && Object.hasOwn(R.branch(S).edits[o.id] || {}, k)).length;
    place.replaceChildren(...[
      one && deed && mine(bare(deed), label.deed),
      basis && h("p", { className: "mark" }, basis), idea && plain("כבר עשיתי את זה", () => { draw(true); $("o-deed").focus(); }),
      one && shape("down"),
      one && h("div", { className: "thing", "data-from": R.origin(S, "gives") }, h("span", { className: "chip" }, ["טיוטה של Claude", "טיוטה של Claude, עם תיקון שלכם", "המילים שלכם"][fixed]), h("h2", { id: "offer-name" }, o.name), h("p", {}, h("span", { className: "sr" }, label.gives + ": "), bare(o.gives) + ".")),
      LED[changed?.led] && h("p", { className: "mark led" }, LED[changed.led]),
      stand && h("label", { className: "row lone stand" }, h("input", { id: "o-stand", type: "checkbox", checked: R.settled(S), onchange: (e) => { R.setSettled(S, e.target.checked); draw(); $("o-stand").focus({ preventScroll: true }); } }),
        h("span", {}, h("strong", {}, stands), stand.kind === "no_way" ? h("span", { className: "gives" }, "למי: " + o.buyers[0].who + ".") : !(one && deed.includes(stand.quote)) && h("span", { className: "gives" }, "״" + bare(cut(stand.quote, 90)) + "״"), h("span", { className: "then" }, next))),
      behind.length && h("details", { className: "how" }, h("summary", {}, "איך הגענו לזה"), h("ol", { className: "chain" }, behind)),
    ].filter(Boolean));
    settled(null);
  };
  return { place, draw };
}
/** Sends the story again with a line added under it, only on a press. Nothing on the screen changes until an answer is here. */
function resend(label, words, freeze) {
  const note = status(), send = also(label, check), stop = plain("לעצור", () => sending?.abort());
  stop.hidden = true;
  const wait = (on) => { checking = on; send.disabled = on; stop.hidden = !on; freeze(on); };
  async function check() {
    const text = words();
    if (!text) return;
    if (inspectText(text).findings.length) { note.textContent = KEPT.private; return; }
    let answer = null;
    if (!R.known(S, text)) {
      wait(true); note.textContent = WAIT;
      const came = await askClaude(text);
      wait(false);
      if (!came) return;
      if (came.fail || came.answer.route !== "options") { note.textContent = KEPT[came.fail === "rate_limited" || came.fail === "budget" ? "today" : came.fail ? (KEPT[came.fail] ? came.fail : "other") : "none"]; return; }
      answer = came.answer;
    }
    R.openCorrected(S, text, answer); $("story-text").value = text;
    show("offer", { push: false });
  }
  return { note, act: h("div", { className: "act" }, send, stop) };
}
function recheck(freeze) {
  const { note, act } = resend("לבדוק מחדש לפי התיקון", () => R.corrected(S), freeze);
  const box = h("div", { className: "ask", hidden: true }, h("p", {}, "ההצעה והאנשים נכתבו לפני התיקון שלכם."), h("p", { className: "hint" }, "הסיפור יישלח שוב אל Claude, עם התיקון."), act, note);
  return { box, paint: (open) => { box.hidden = !MODEL || !!open || !R.outdated(S); if (!box.hidden && !checking) note.textContent = ""; } };
}
/**
 * The one question whose answers lead to different offers: what changed there, and who brought it about. It is asked only
 * when the story does not say, below the button that goes on, so whoever is content with the offer just goes on.
 */
function gapBox(freeze) {
  // What was typed is kept with the offer it is about: a failure, a stop or a look at another screen must not lose it.
  const at = R.branch(S), err = error("gap-error"), text = h("textarea", { id: "gap-text", rows: 2, maxLength: 500, value: at.gapDraft, "aria-describedby": "gap-hint gap-error", oninput: () => { at.gapDraft = text.value; text.removeAttribute("aria-invalid"); err.textContent = ""; } });
  const { note, act } = resend("לחפש שוב עם התשובה", () => {
    const { cleaned, findings } = inspectText(text.value.trim());
    if (!text.value.trim()) { complain(err, "כתבו משפט אחד, או המשיכו בלי זה.", text); return ""; }
    if (findings.length) { text.value = at.gapDraft = cleaned; complain(err, PRIVATE, text); return ""; }
    return R.filled(S, text.value);
  }, (on) => { text.disabled = on; freeze(on); });
  const box = h("section", { className: "part gap", hidden: true }, h("div", { className: "field" }, h("label", { htmlFor: "gap-text" }, "מה השתנה שם מאז, ומי גרם לזה?"), h("p", { className: "hint", id: "gap-hint" }, "עוד לא כתבתם את זה, וזה יכול לשנות את ההצעה. הסיפור יישלח שוב אל Claude."), text), act, note);
  return { box, paint: (open) => { box.hidden = !MODEL || !!open || !R.gap(S) || R.outdated(S) || R.settled(S); } };
}
function offerScreen() {
  if (turn) return turnScreen();
  const b = R.branch(S), options = b.result?.options || [], err = error("offer-error");
  const next = () => {
    if (!b.choice) { complain(err, "סמנו אחת מהאפשרויות.", $("options").querySelector("input")); return; }
    R.tidy(S);
    if (!R.offerReady(S)) { complain(err, "מלאו את השדה הזה כדי להמשיך.", ["o-gives", "o-name"].map($).find((x) => !x.value.trim())); return; }
    // Whatever the story already settled about the people is not asked again.
    show(!R.settled(S) ? "who" : R.link(S) === "asked" ? "price" : "message");
  };
  const blank = () => ["gives", "name", "deed"].map((k) => offerField(k)), empty = () => ["o-gives", "o-name"].map($).find((x) => x && !x.value.trim());
  if (!options.length) { b.choice = "own"; return [head("מה אתם רוצים להציע?"), S.text && mine(cut(S.text, 220)), ...blank(), err, main(until(go("הלאה", next), empty)), sketchBox()]; }
  const undo = R.before(S) && h("p", { className: "mark" }, "כך זה נראה עם מה שהוספתם. ", plain("לחזור להצעה הקודמת", () => { const to = R.before(S); R.openBranch(S, to); S.text = $("story-text").value = to; show("offer", { push: false }); }));
  // Two answers to one question, side by side and equally easy to press. While the lines are open the same two places save, or give up.
  const one = options.length === 1, up = () => scrollTo({ top: 0, behavior: "instant" });
  const ask = one ? head("הבנו נכון?", "קראנו מה שכתבתם") : head("ממה להתחיל?", "בהודעה מציעים דבר אחד."), open = head("מה לתקן?", "קראנו מה שכתבתם");
  ask.setAttribute("aria-describedby", "offer-name");
  const on = until(one ? shaped("yes", go("כן, הלאה", next)) : go("הלאה", next), () => (!b.choice ? $("options") : b.choice === "own" ? empty() : null));
  const fix = shaped("pen", also(one ? "לא בדיוק" : "לתקן", () => { draw(true); if (one) { up(); open.focus({ preventScroll: true }); } else place.focus(); })), bar = main(on);
  const other = one && h("div", { className: "act" }, plain("זה לא זה. לספר על משהו אחר", () => show("story")));
  const freeze = (wait) => { place.inert = fix.disabled = wait; if (!one) $("options").querySelectorAll("input").forEach((x) => { x.disabled = wait; }); };
  const again = recheck(freeze), missing = gapBox(freeze);
  const { place, draw } = wayOf(one, (ways) => {
    const after = (way) => () => { way(); if (one) up(); fix.focus({ preventScroll: one }); };
    again.paint(ways); missing.paint(ways); err.textContent = ""; if (other) other.hidden = !!ways;
    if (one) (ways ? ask : open).replaceWith(ways ? open : ask);
    bar.replaceChildren(...(ways ? [go("לשמור", after(ways.save)), plain("ביטול", after(ways.cancel))] : [on, fix]));
    if (ways) return;
    const o = R.offer(S), row = place.closest("fieldset")?.querySelector("input:checked")?.parentElement;
    if (row) { row.querySelector("strong").textContent = o.name; row.querySelector(".gives").textContent = o.gives.replace(/[.\s]+$/, "") + "."; }
    paintSteps();
  });
  if (one) { b.choice = options[0].id; draw(); return [ask, undo, place, again.box, err, bar, missing.box, other, sketchBox()]; }
  const own = h("div", { className: "under" });
  // Written by hand, the offer has no people and no question. One press sends the story again with these words under it.
  const read = MODEL && resend("לשלוח שוב עם מה שכתבתם", () => { const text = R.ownLine(S); if (!text) complain(err, "כתבו קודם מה יש ללקוח בסוף.", $("o-gives")); return text; }, (on) => { own.querySelectorAll("textarea, input").forEach((x) => { x.disabled = on; }); freeze(on); });
  const readBox = read && h("div", { className: "ask", id: "own-read" }, h("p", {}, "רוצים גם למי לפנות ומה לשאול?"), read.act, read.note);
  const box = rows("options", "אפשרויות מהסיפור שלכם", [...options.map((o) => [o.id, b.edits[o.id]?.name || o.name, h("span", { className: "gives" }, (b.edits[o.id]?.gives || o.gives) + ".")]), ["own", "משהו אחר"]], b.choice, (v) => { b.choice = v; settle(); });
  function settle() {
    err.textContent = ""; place.remove(); own.remove(); bar.replaceChildren(on);
    if (!b.choice) return;
    const row = box.querySelector("input[value=" + b.choice + "]").closest("label");
    if (b.choice === "own") { again.paint(); missing.paint(); own.replaceChildren(...blank(), ...(readBox ? [readBox] : [])); row.after(own); paintSteps(); } else { row.after(place); draw(); }
  }
  settle();
  return [ask, undo, box, again.box, err, bar, missing.box, sketchBox()];
}

/* ---------- 3. for whom ---------- */
/** What they knew how to do is what can serve someone else too, so it stands over the people it led to. */
const knew = (o) => o.skill.trim() && h("p", { className: "knew" }, "מה שידעתם לעשות: ", h("strong", {}, o.skill.trim().replace(/[.\s]+$/, "") + "."));
/** Why these people, in the words of the page and not of the model. Who they are is a guess in all of them. */
const WHY = { want: "עליהם כתבתם", reach: "לפי מה שכתבתם, יש לכם דרך אליהם", same: "כמו במקרה שסיפרתם", moment: "אולי אותו קושי" };
const why = (x, i) => (!i && R.stand(S)?.kind === "no_way" ? "עליהם כתבתם" : x.from === "same" && R.employee(S) ? "כמו מקום העבודה מהסיפור. בדקו שזה לא מתחרה בו" : WHY[x.from]);
function whoScreen() {
  const o = R.offer(S), p = R.pick(S), err = error("who-error"), over = "מציעים: " + o.name;
  const own = field("w-own", "מי הם?", { value: p.who, hint: "סוג של אנשים או עסקים. למשל: בעלי בתי קפה קטנים.", oninput: (v) => { R.setPick(S, { buyer: "own", who: v }); paintSteps(); }, max: 80 });
  const ownBox = h("div", { className: o.buyers.length ? "under" : "", hidden: o.buyers.length > 0 && p.buyer !== "own" }, own);
  if (!o.buyers.length) R.setPick(S, { buyer: "own" });
  const picked = (v) => { R.setPick(S, { buyer: v }); ownBox.hidden = v !== "own"; err.textContent = ""; paintSteps(); };
  const next = () => {
    if (!R.pick(S).buyer) { complain(err, "סמנו עם מי מתאים לכם לעבוד עכשיו.", $("buyers").querySelector("input")); return; }
    if (!R.audience(S)) { complain(err, "כתבו מי הם, בכמה מילים.", $("w-own")); return; }
    show("link");
  };
  return [head(o.buyers.length ? "עם מי מאלה מתאים לכם לעבוד עכשיו?" : "למי זה יכול לעזור?", over), o.buyers.length ? knew(o) : null,
    o.buyers.length ? rows("buyers", "עם מי מאלה מתאים לכם לעבוד עכשיו?", [...o.buyers.map((x, i) => ["b" + i, x.who, why(x, i) && h("span", { className: "why" }, why(x, i) + "."),
      x.moment && h("span", { className: "then maybe" }, "אולי תשמעו: " + x.moment + (/[?]$/.test(x.moment) ? "" : ".")), x.assumes && h("span", { className: "then" }, "עוד לא יודעים אם " + x.assumes + ". את זה שואלים קודם.")]), ["own", "מישהו אחר"]], p.buyer, picked, "אלה ניחושים לבדיקה.") : null,
    ownBox, err, main(until(go("הלאה", next), () => (!R.pick(S).buyer ? $("buyers") : R.audience(S) ? null : $("w-own")))), sketchBox()];
}
/** What each answer leads to is said once it is chosen. Before that the answers alone are enough to choose by. */
function linkScreen() {
  const o = R.offer(S), a = R.audience(S), err = error("link-error"), then = (text) => h("span", { className: "then" }, text);
  const next = () => { if (!R.link(S)) { complain(err, "סמנו תשובה אחת.", $("link").querySelector("input")); return; } show(R.link(S) === "asked" ? "price" : "message"); };
  return [head("יש לכם מישהו כזה שאפשר לכתוב לו?", "למי: " + a.who), a.decides && h("p", { className: "hint" }, "מי שמאשר שם תשלום: " + a.decides + "."),
    rows("link", "יש לכם מישהו כזה שאפשר לכתוב לו?", [
      ["know", "כן, ועוד לא דיברנו על זה", then("נכתוב לו שאלה אחת. עדיף מי שכבר סיפר שזה מציק לו.")],
      !R.isJob(S) && ["asked", "כן, וכבר ביקשו ממני את זה", then("נכתוב הצעה עם היקף ומחיר.")],
      ["through", "לא, אבל מישהו יכול לחבר", then("נבקש היכרות.")],
      o.deed.trim() && ["past", "לא, אבל יש מי שכבר עזרתי לו", then("נשאל מה השתנה אצלו, ונבקש היכרות.")],
      ["group", "לא, ואין לי את מי לשאול", then("נראה איפה לחפש אותם, ונכתוב שאלה אחת.")],
    ].filter(Boolean), R.link(S), (v) => { R.setLink(S, v); err.textContent = ""; paintSteps(); }),
    err, main(until(go("לכתוב את ההודעה", next), () => (R.link(S) ? null : $("link")))), sketchBox()];
}

/* ---------- 4. the message ---------- */
const TO = { know: (w) => w, through: (w) => "מישהו שמכיר " + w, past: () => (R.offer(S).deed ? "מישהו שכבר עזרתם לו" : "מישהו שמכיר הרבה אנשים"), group: (w) => "קבוצה שיש בה " + w, asked: () => (S.told ? "מי שסיפר לכם מה קרה לו" : "מי שביקש את זה") };
/** What went out went to these people, in this way. For anyone else the message is a new one. */
const target = () => [S.text, R.branch(S).choice, R.pick(S).buyer, R.link(S)].join("\n");
function messageScreen() {
  const how = R.link(S), a = R.audience(S), sale = how === "asked", many = how === "group";
  const fit = () => { msg.style.height = "auto"; msg.style.height = msg.scrollHeight + 4 + "px"; };
  const msg = h("textarea", { id: "msg", value: R.message(S), rows: 8, maxLength: 2500, oninput: () => { R.editMessage(S, msg.value); refresh(false); } });
  const redo = plain("לחזור לנוסח המוצע", () => { R.resetMessage(S); refresh(); });
  // The short request stays as it is. The sentence such a person says is a guess, so it goes in only on a press. One line, because little is read before the button.
  const bell = R.sign(S) && h("div", { id: "m-sign" }, plain("להוסיף משפט שיעזור לו להיזכר במישהו", () => { R.addSign(S); refresh(); }));
  const old = h("p", { className: "mark" }, "שיניתם פרט אחרי שערכתם את ההודעה, והיא לא התעדכנה.");
  const note = status(), err = error("msg-error"), to = () => R.sendTo(many ? "" : S.person);
  const refresh = (text = true) => { if (text) msg.value = R.message(S); words.textContent = many ? "להעתיק את ההודעה" : to(); redo.hidden = !R.edited(S); old.hidden = !R.stale(S); if (bell) bell.hidden = !R.canSign(S); if (unsure) unsure.hidden = !R.message(S).includes(a.question); if (tests) tests.hidden = unsure.hidden; fit(); paintSteps(); };
  const lacks = () => (sale && !R.edited(S) && R.missing(S)[0]) || "";
  const ready = () => {
    const gap = lacks();
    if (gap === "ready") made.open = true;
    if (gap) { complain(err, { ready: "כתבו מה יהיה מוכן.", until: "כתבו עד מתי. מחיר בלי מועד קשה לקבל.", price: "כתבו סכום אחד." }[gap], $("p-" + gap)); return false; }
    err.textContent = "";
    return true;
  };
  // Before it goes out: is it clear, and when to send it. After: what came back. Never both at once.
  const sent = () => { top.replaceChildren(...head(sale ? "ההצעה שלכם." : many ? "השאלה שלכם." : "ההודעה שלכם.", over).childNodes); after.hidden = false; came.hidden = mine.hidden = true; if (S.sent === target()) { wa.className = "also"; wa.parentElement?.classList.remove("main"); back.className = "go"; if (check) check.hidden = true; if (!plan.open) plan.hidden = true; } };
  const setScope = (k) => (v) => { R.setScope(S, { [k]: v }); err.textContent = ""; refresh(); };
  const c = R.scope(S);
  // One thing leads here, the message. Above it only what is missing from it; what is already filled in opens on a press, below.
  const made = sale && h("details", { className: "later", open: !c.ready.trim() }, h("summary", {}, "לשנות עוד פרטים"), field("p-ready", "מה יהיה מוכן?", { value: c.ready, rows: 2, hint: "אם כל פרויקט יוצא אחרת, כתבו רק את החלק הראשון.", oninput: setScope("ready"), max: 220 }),
    h("label", { className: "row lone" }, h("input", { id: "p-again", type: "checkbox", checked: c.again, onchange: (e) => setScope("again")(e.target.checked) }), h("span", {}, "כבר עבדתי בשביל האדם הזה, לא צריך לספר לו מה עשיתי")));
  const blanks = sale && h("div", { className: "blanks" },
    h("div", { className: "two" }, field("p-until", "מתי זה יהיה מוכן?", { value: c.until, placeholder: "עד יום חמישי", oninput: setScope("until"), max: 60 }), field("p-price", "מחיר בשקלים", { value: c.price, oninput: setScope("price"), max: 40, inputMode: "numeric" })),
    h("details", {}, h("summary", {}, "לא יודעים כמה לבקש?"), h("p", {}, "העריכו כמה שעות זה ייקח, כולל תיקונים, וכמה אתם צריכים להרוויח בשעה. הכפילו, ואמרו סכום אחד לכל העבודה. אם כבר שילמו לכם על משהו דומה, התחילו משם.")));
  // A chat that is ready to go: who it is for at its head, and the words in it, open to change. A name may be left out, and it looks that way.
  const chat = h("div", { className: "chat" },
    many ? h("div", { className: "to" }, shape("group"), "קבוצה") : h("div", { className: "to" }, h("label", { htmlFor: "m-person" }, shape("person"), h("span", { className: "sr" }, "איך קוראים למי שתכתבו לו? אפשר גם בלי שם.")), h("input", { id: "m-person", type: "text", value: S.person, placeholder: "שם, אם רוצים", maxLength: 40, autocomplete: "off", oninput: (e) => { R.setPerson(S, e.target.value); refresh(); } })),
    h("div", { className: "bub" }, msg, h("label", { className: "pen", htmlFor: "msg" }, shape("pen"), h("span", { className: "sr" }, "ההודעה. שנו מה שלא נשמע כמוכם."))));
  const day = field("m-day", "יום", { type: "date", value: S.day, oninput: (v) => { S.day = v; } }), time = field("m-time", "שעה", { type: "time", value: S.time, oninput: (v) => { S.time = v; } });
  const planNote = status();
  const plan = h("details", { className: "later", id: "later", open: !!S.day }, h("summary", {}, "לא עכשיו? לקבוע ביומן מתי"), h("p", { className: "hint" }, "הקובץ נכנס ליומן שלכם, עם ההודעה בפנים."), h("div", { className: "two" }, day, time),
    also("לשמור ביומן", async () => {
      if (!ready()) return;
      const at = plannedAt(S.day, S.time);
      if (!at) { planNote.textContent = "בחרו יום ושעה שעוד לא עברו."; return; }
      save(sendFile({ at, person: S.person, message: R.message(S), wa: R.waLink(R.message(S)), back: await backLink() }), "מצפן-לכתוב.ics");
      planNote.textContent = "הקובץ ירד. פתחו אותו כדי להוסיף ליומן."; sent();
    }), plain("להעתיק קישור שמחזיר לכאן", keepLink(() => planNote)), planNote);
  const clear = "מה הבנת שאני מציע, ולמי?", clearNote = status();
  const check = !sale && h("details", { className: "later" }, h("summary", {}, "להראות קודם למישהו קרוב"), h("p", {}, "הראו לו את ההודעה, ושאלו רק: ״" + clear + "״ אם התשובה רחוקה ממה שהתכוונתם, שנו את המשפט הראשון."), plain("להעתיק את השאלה", () => copy(clear, clearNote, "השאלה הועתקה.")), clearNote);
  // The open guess is named only while the message still holds the question that checks it.
  const unsure = !sale && a.assumes && h("p", { className: "seen" }, h("span", {}, "מה עוד לא יודעים על " + a.who + ":"), "אם " + a.assumes + ". השאלה שבהודעה בודקת את זה.");
  // Whoever came straight here never passed the screen that says what is still a guess. So one line says what the question is for.
  const tests = unsure && R.settled(S) && h("p", { className: "hint", id: "m-tests" }, "השאלה בודקת אם " + a.assumes + ".");
  // After sending, the same way in stands higher, beside the reminder.
  const came = plain("כבר ענו לי", () => show("news"));
  const signs = h("details", { className: "later" }, h("summary", {}, "מה התשובה תגיד לכם"), unsure, h("dl", {}, sale
    ? [h("dt", {}, "כן, או בקשה לשנות משהו"), h("dd", {}, "אפשר לסכם היקף ולהתחיל."), h("dt", {}, "יקר לי, או שתיקה"), h("dd", {}, "שאלו איזה חלק הכי דחוף, והציעו רק אותו.")]
    : how === "know" || many ? [h("dt", {}, "סיפרו על מקרה שקרה להם"), h("dd", {}, "יש על מה לדבר. חזרו לכאן ונכתוב הצעה עם מחיר."), h("dt", {}, "אמרו רעיון יפה, בלי מקרה"), h("dd", {}, "זו מחמאה. עוד לא יודעים אם צריך את זה.")]
    : [h("dt", {}, "נתנו לכם שם"), h("dd", {}, "חזרו לכאן ונכתוב לאדם הזה שאלה אחת."), h("dt", {}, "לא עלה להם אף אחד"), h("dd", {}, "שאלו עוד אדם אחד, או בחרו אנשים אחרים.")]));
  const backNote = status(), mine = h("p", { className: "fine" }, many ? "שום דבר לא נשלח עד שתשלחו בעצמכם. ההודעה נשארת אצלכם." : "שום דבר לא נשלח עד שתשלחו בעצמכם בוואטסאפ. השם וההודעה נשארים אצלכם.");
  // Once it went out, the button that stands out is the next step, and the window moves to it.
  const back = also("מה ענו לכם?", () => show("news")), gone = () => { S.sent = target(); sent(); note.scrollIntoView({ block: "center" }); };
  const after = h("section", { className: "part", hidden: true }, h("p", { className: "strong" }, "שלחתם? כשיענו, חזרו לכאן."), h("div", { className: "act" },
    back,
    remind(() => backNote),
    plain("להעתיק קישור לחזרה", keepLink(() => backNote))), backNote, signs,
    h("p", { className: "fine" }, "בפעם הבאה אפשר גם לבד: מה היה קשה, מה עשיתם, מה השתנה, ולמי עוד זה קורה."));
  const words = h("span"), byChat = () => { if (!ready()) return; const u = R.waLink(msg.value); if (!u) { note.textContent = "ההודעה ארוכה מדי לקישור. העתיקו אותה."; return; } window.open(u, "_blank", "noopener"); note.textContent = "וואטסאפ נפתח עם ההודעה. שם בוחרים למי לשלוח."; gone(); };
  const byCopy = async () => { if (!ready()) return; await copy(msg.value, note, many ? "ההודעה הועתקה. הדביקו אותה בקבוצה, ושלחו." : "ההודעה הועתקה. הדביקו אותה בצ׳אט או במייל, ושלחו."); gone(); };
  // A group is found in a search, not in a list of chats. So there the full button copies.
  const wa = go("", many ? byCopy : byChat); wa.append(...(many ? [] : [shape("send")]), words); until(wa, () => { const gap = lacks(); return gap ? $("p-" + gap) : null; });
  const bar = main(wa), over = "למי: " + TO[how](a.who), top = head(sale ? "שלחו הצעה אחת, עם מחיר." : many ? "השאלה מוכנה. איפה שואלים?" : "ההודעה מוכנה. לשלוח?", over);
  // The story led here without asking. Whoever cannot ask that person still has the search, one press away.
  const elsewhere = how === "past" && R.settled(S) && plain("לא מתאים לכתוב לו. לראות איפה לחפש", () => { R.setLink(S, "group"); show("message"); });
  if (S.sent === target()) sent();
  queueMicrotask(() => refresh(false));
  return [top,
    sale && h("p", { className: "hint" }, "מה שתמלאו ייכנס להודעה, במקום הנקודות."),
    many && whereBox(a.who),
    blanks, h("div", { className: "letter" }, chat, old, redo), bell, tests, err,
    bar, h("div", { className: "act" }, plain(many ? "או לשלוח בוואטסאפ" : "או להעתיק", many ? byChat : byCopy), elsewhere), note, mine, after, made, check, plan, came];
}
/** For whoever has nobody to ask, the question alone is no help. So before it: where to look, and what to do once one is found. */
const FINDS = { map: "עסקים כאלה במפה", groups: "קבוצות בפייסבוק", circles: "ארגונים וקבוצות אחרות" };
const whereBox = (who) => { const to = (how) => () => { R.setLink(S, how); show("message"); };
  return h("section", { className: "where", "aria-label": "איפה לחפש" }, h("ul", {}, R.searches(who).map((x) => h("li", { className: x.kind }, h("a", { href: x.url, target: "_blank", rel: "noopener noreferrer" }, FINDS[x.kind]), h("span", {}, "״" + x.text + "״")))),
    h("p", { className: "hint" }, "החיפוש נפתח בגוגל. בקבוצה, בדקו קודם שמותר לשאול."), h("div", { className: "act" }, plain("מצאתי אחד, לכתוב רק לו", to("know")), plain("מישהו יכול לחבר", to("through")))); };
const remind = (note) => plain("תזכורת ליומן, " + (askDay(plannedAt(S.day, S.time) || new Date()).moved ? "ביום ראשון" : "בעוד יומיים"), async () => { const asked = R.audience(S)?.question; save(askFile({ from: plannedAt(S.day, S.time) || new Date(), person: R.link(S) === "group" ? "" : S.person, offer: R.offer(S).name, question: asked && R.message(S).includes(asked) ? asked : "", back: await backLink() }), "מצפן-מה-ענו.ics"); note().textContent = "הקובץ ירד. ביומן יהיה קישור שמחזיר לכאן."; });
/** The link holds what was written, so it is made only on a press. From then on a refresh returns here too. */
const keepLink = (note) => async () => {
  const url = await backLink();
  history.replaceState({ view }, "", new URL(url).pathname + location.search + new URL(url).hash);
  S.keep = S.fresh = true;
  await copy(url, note(), "הקישור הועתק. מי שמחזיק בו יכול לקרוא מה שכתבתם, אז שלחו אותו רק לעצמכם.");
};

/* ---------- coming back with an answer ---------- */
const NEWS = [["story", "סיפרו על מקרה שקרה להם"], ["price", "שאלו כמה זה עולה, או ביקשו את זה"], ["praise", "אמרו שזה רעיון יפה, בלי מקרה"], ["name", "נתנו לי שם של מישהו"], ["notus", "זה לא קורה אצלם"], ["silence", "עוד לא ענו"], ["notsent", "עוד לא שלחתי"], ["stop", "החלטתי לעצור"]];
/** After a price the answers are different ones. */
const SALE_NEWS = [["yes", "הסכימו"], ["change", "רוצים, עם שינוי"], ["dear", "אמרו שזה יקר"], ["no", "אמרו שזה לא מתאים להם"], ...NEWS.slice(-3)];
const NEWS_NAME = Object.fromEntries([...NEWS, ...SALE_NEWS]);
function newsScreen() {
  const err = error("news-error"), how = R.link(S);
  const list = how === "asked" ? SALE_NEWS : NEWS.filter(([k]) => (k === "name" ? ["through", "past", "group"].includes(how) : k === "price" ? !R.isJob(S) : true));
  if (!list.some(([k]) => k === S.news)) S.news = "";
  const asked = R.audience(S)?.question;
  return [head("מה ענו לכם?", asked && R.message(S).includes(asked) ? "שאלתם: ״" + asked + "״" : "הצעתם: " + R.offer(S).name), rows("news", "מה ענו לכם?", list, S.news, (v) => { S.news = v; err.textContent = ""; }), err,
    main(until(go("מה עכשיו", () => { if (!S.news) { complain(err, "סמנו תשובה אחת.", $("news").querySelector("input")); return; } show("result"); }), () => (S.news ? null : $("news")))), sentBox()];
}
/** After a group the next step is one person, so the first thing to say is who. */
const another = () => { if (R.link(S) === "group") { S.sent = false; show("who"); return; } if (R.link(S) === "asked") R.setLink(S, "know"); R.setPerson(S, ""); S.sent = false; S.day = S.time = ""; show("message"); };
const others = () => show("who");
const toPrice = () => { S.told = S.news === "story"; S.sent = false; R.setLink(S, "asked"); show("price"); };
function resultScreen() {
  const sale = R.link(S) === "asked", job = R.isJob(S), note = status();
  const act = (...b) => h("div", { className: "act" }, ...b), send = (text, done = "השאלה הועתקה. עכשיו הדביקו ושלחו.") => { const b = go(done.startsWith("הסיכום") ? "להעתיק את הסיכום" : done.startsWith("ההודעה") ? "להעתיק את ההודעה" : "להעתיק את השאלה", async () => { await copy(text, note, done); const next = b.nextElementSibling; if (next) { b.className = "also"; next.className = "go"; } }); return b; };
  const deal = R.agreed(S), someone = (f) => f("לכתוב לעוד מישהו", another);
  // What came back is compared with what was guessed, and only when the guess was really asked about.
  const asked = R.audience(S), guess = asked?.assumes && R.message(S).includes(asked.question) ? asked.assumes : "";
  const differ = S.news === "story" && guess && h("details", { className: "later" }, h("summary", {}, "הבעיה שלהם אחרת? לתקן את ההצעה"), h("p", {}, "ניחשנו ש" + guess + ". מה שהם סיפרו שווה יותר."), also("לשנות את ההצעה לפי מה שסיפרו", () => show("offer")));
  // The headline is what to do now, the line under it is why, the sheet is what to send, and the first button does what the headline says.
  // Until it is copied only the copying stands out. After that, the step that comes next does.
  const R1 = {
    story: job ? ["בקשו שיחה של רבע שעה.", "יש על מה לדבר. ספרו בה מה עשיתם במקרה דומה.", "תודה שסיפרת. עשיתי משהו דומה, ואשמח לספר איך. נוח לך לדבר רבע שעה השבוע?", (x) => [send(x, "ההודעה הועתקה. עכשיו הדביקו ושלחו."), someone(plain)]]
      : ["שאלו אם הם רוצים הצעה.", "זה באמת קרה להם. עוד לא אמרו שישלמו.", "תודה שסיפרת. אפשר לשלוח לך הצעה קצרה, עם מה שזה כולל וכמה זה עולה?", (x) => [send(x), plain("אמרו כן? לכתוב הצעה עם מחיר", toPrice), someone(plain)]],
    price: ["כתבו הצעה עם מחיר.", "חלק ראשון קטן מספיק.", "", () => [go("לכתוב הצעה עם מחיר", toPrice)]],
    praise: ["שאלו עוד שאלה אחת.", "זו מחמאה. עוד לא יודעים אם זה קורה להם.", "תודה, זה עוזר לי. מתי בפעם האחרונה זה קרה אצלך, ומה עשית אז?", (x) => [send(x), someone(plain)]],
    name: ["כתבו לאדם הזה.", "אותה הצעה, עם שאלה אחת אליו. ספרו מי חיבר ביניכם.", "", () => [go("לכתוב לו", () => { R.setLink(S, "know"); another(); })]],
    notus: ["שאלו עוד אדם אחד.", (guess ? "ניחשנו ש" + guess + ", וכאן זה לא כך. " : "") + "אם גם אצל השני זה לא קורה, חפשו אנשים אחרים.", "", () => [someone(go), plain("לבחור אנשים אחרים", others)]],
    silence: ["בינתיים, כתבו לעוד אדם אחד.", "שקט הוא עוד לא תשובה. תנו לזה יומיים מיום השליחה.", "", () => [someone(go), remind(() => note)]],
    notsent: ["מה עצר אתכם?", "", "", () => [also("ההודעה לא נשמעת כמוני", () => { S.sent = false; show("message"); $("msg").focus(); }), also("אין לי למי לשלוח", () => { if (sale || R.link(S) === "group") return others(); S.sent = false; R.setLink(S, "group"); show("message"); }), also("לא עכשיו", () => { S.sent = false; show("message"); $("later").open = true; $("m-day").focus(); })]],
    stop: ["גם זו החלטה.", "אם ראיתם שלא צריכים את זה, גיליתם את זה לפני שבניתם.", "", () => [go("לספר על פעם אחרת", () => { $("story-text").value = ""; show("story"); })]],
  };
  if (sale) Object.assign(R1, {
    yes: ["שלחו להם מה סיכמתם.", "כדי שתתחילו מאותו מקום.", deal, (x) => [send(x, "הסיכום הועתק. עכשיו הדביקו ושלחו.")]],
    change: ["שנו את ההצעה, ושלחו שוב.", "אם המחיר יורד, גם העבודה צריכה לרדת.", "", () => [go("לשנות את ההצעה", () => show("price"))]],
    dear: ["שאלו מה הכי דחוף.", "אפשר להתחיל מחלק אחד.", "איזה חלק מזה הכי דחוף לך עכשיו?", (x) => [send(x), plain("להציע רק חלק", () => show("price"))]],
    no: ["שאלו מה לא התאים.", "", "תודה שאמרת. מה חסר בזה, או מה לא מתאים?", (x) => [send(x), someone(plain)]],
    silence: ["חכו יומיים, ואז הציעו חלק אחד.", "שקט הוא עוד לא תשובה. שאלו איזה חלק הכי דחוף להם, והציעו רק אותו.", "", () => [go("לשנות את ההצעה", () => show("price")), remind(() => note)]],
  });
  const [title, line, text, buttons] = R1[S.news];
  return [head(title, NEWS_NAME[S.news]), line && h("p", { className: "lead" }, line), text && h("div", { className: "paper" }, h("p", {}, text)), act(...buttons(text)), note, differ, sentBox()];
}

/* ---------- opening ---------- */
async function openLink() {
  const j = await decodeJourney(location.hash);
  if (!j) { $("story-status").textContent = "הקישור לא שלם, אז לא הצלחנו לפתוח ממנו. אפשר להתחיל כאן מחדש."; history.replaceState({ view: "story" }, "", location.pathname + location.search); return; }
  drop(); S = R.fromLink(j); S.keep = true;
  $("story-text").value = S.text;
  const at = R.reach(S);
  if (at === 3) S.sent = target();
  show(at === 3 ? "news" : at === 2 ? "who" : "offer", { push: false });
  history.replaceState({ view }, "", location.pathname + location.search + location.hash);
  follow();
}
if (!MODEL) { $("story-privacy").hidden = $("story-alone").hidden = true; $("story-go").textContent = "להמשיך"; }
wake();
if (location.hash.startsWith("#c=")) openLink(); else history.replaceState({ view: "story" }, "", location.pathname + location.search);
