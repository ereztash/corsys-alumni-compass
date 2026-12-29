import { inspectText } from "./privacy.js";
import { decodeJourney, encodeJourney } from "./resume-link.js";
import { askFile, plannedAt, sendFile } from "./road-calendar.js";
import * as R from "./road-state.js";

const $ = (id) => document.getElementById(id);
const query = new URLSearchParams(location.search);
// Links made for the earlier version keep opening it.
if (["ux", "aarrr", "measure", "atlas", "bridge", "demo", "gate", "history", "ownership", "remap", "research", "access"].some((k) => query.has(k))) location.replace("/classic.html" + location.search + location.hash);
const MODEL = query.get("model") !== "0";

let S = R.newState(), sending = null, checking = false, view = "story";
const FAIL = {
  rate_limited: "הגעתם למספר הפעמים שאפשר לשלוח ביום אחד. אפשר למלא לבד עכשיו, או לחזור מחר.",
  budget: "Claude לא זמין יותר היום. אפשר למלא לבד עכשיו, או לחזור מחר.",
  not_connected: "Claude לא מחובר בגרסה הזאת. אפשר למלא לבד.",
  local_only: "Claude לא מחובר בגרסה הזאת. אפשר למלא לבד.",
  other: "לא הגיעה תשובה. מה שכתבתם נשאר כאן, ואפשר לנסות שוב.",
};
/** The same failures when only a correction was sent: nothing is lost, and going on is always possible. */
const KEPT = { today: "אי אפשר לבדוק שוב היום. התיקון נשמר, ואפשר להמשיך איתו.", other: "לא הגיעה תשובה. התיקון נשמר, ואפשר לנסות שוב.", none: "מהתיקון לא יצאה הצעה חדשה. הקודמת נשארה, עם המילים שלכם.", stopped: "עצרנו. התיקון נשמר.", private: "בתיקון יש פרט מזהה, כמו מייל או טלפון. הורידו אותו ולחצו שוב." };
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
/** A small sign that corrects what stands beside it. Its words are for whoever listens to the page. */
const pen = (text, onclick) => h("button", { type: "button", className: "plain pen", onclick }, h("span", { className: "sr" }, text), pencil());
const plain = (text, onclick) => h("button", { type: "button", className: "plain", onclick }, text);
const main = (...b) => h("div", { className: "act main" }, ...b);
const SVG = "http://www.w3.org/2000/svg";
function pencil() { const s = document.createElementNS(SVG, "svg"), d = document.createElementNS(SVG, "path"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("class", "pencil"); s.setAttribute("aria-hidden", "true"); d.setAttribute("d", "M4 20l1-5L16 4l4 4L9 19l-5 1zM13.5 6.5l4 4"); s.append(d); return s; }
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
function show(name, { push = true, focus = true } = {}) {
  if (checking && name !== "offer") sending?.abort();
  view = name;
  const step = stepOf(name);
  $("story").hidden = name !== "story";
  $("view").hidden = name === "story";
  // A screen is one column of work. What stands beside it on a wide screen comes after it on a narrow one.
  const parts = name === "story" ? [] : SCREENS[name]().flat().filter(Boolean), beside = parts.filter((x) => x.matches(".side"));
  $("view").replaceChildren(...(parts.length ? [h("div", { className: "work" }, parts.filter((x) => !beside.includes(x))), ...beside] : []));
  document.title = TITLES[name] + " | מצפן הבוגרים";
  paintSteps(step);
  // Only the name of the step goes into the browser's history. What was written never does.
  if (push && history.state?.view !== name) history.pushState({ view: name }, "", location.pathname + location.search + (S.keep ? location.hash : ""));
  follow();
  if (focus) { scrollTo({ top: 0, behavior: "instant" }); $(name === "story" ? "story-h" : "view-h").focus({ preventScroll: true }); }
}
function paintSteps(step = stepOf(view)) {
  const reach = R.reach(S), notes = { offer: R.offer(S)?.name, who: R.audience(S)?.who };
  for (const b of document.querySelectorAll("#steps button")) {
    const at = R.STEPS.indexOf(b.dataset.step), here = b.dataset.step === step;
    b.disabled = at > reach && !here;
    if (here) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
    let small = b.querySelector("small");
    if (notes[b.dataset.step] && !small) b.append((small = h("small")));
    if (small) small.textContent = notes[b.dataset.step] || "";
  }
  paintSketch();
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
  show(at > R.reach(S) ? "story" : want === "link" && !R.audience(S) ? "who" : want, { push: false });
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
function busy(on) {
  $("story-go").disabled = on; $("story-stop").hidden = !on;
  $("story-text").readOnly = on; $("ask-text").readOnly = on;
  $("story-go").textContent = on ? "Claude קורא את מה שכתבתם" : MODEL ? "למצוא מה להציע" : "להמשיך";
}
const WAIT = "זה לוקח בדרך כלל 10 עד 20 שניות.";
/** The one place that sends anything. Returns nothing when a newer request took its place. */
async function askClaude(text) {
  const run = (sending = new AbortController());
  let answer = null, fail = "";
  try {
    const res = await fetch("/api/value", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text, consent: true, kind: "road" }), signal: AbortSignal.any ? AbortSignal.any([run.signal, AbortSignal.timeout(58000)]) : run.signal });
    answer = await res.json();
    if (!res.ok) fail = answer?.error || "other";
  } catch { fail = run.signal.aborted ? "stopped" : "other"; }
  if (sending !== run) return null;
  sending = null;
  return { answer, fail };
}
function asking(question) { $("ask").hidden = !question; if (question) $("ask-label").textContent = question; $("ask-text").value = ""; }
async function submitStory(event) {
  event?.preventDefault();
  const box = $("story-text"), more = $("ask").hidden ? "" : $("ask-text").value.trim();
  $("story-error").textContent = ""; $("story-status").textContent = ""; box.removeAttribute("aria-invalid");
  if (!$("ask").hidden && !more && box.value.trim() === S.askedFor) { complain($("story-error"), "כתבו משפט אחד בתשובה לשאלה.", $("ask-text")); return; }
  const joined = [box.value.trim(), more].filter(Boolean).join("\n"), { cleaned, findings } = inspectText(joined);
  if (joined.length < 12) { complain($("story-error"), "כתבו משפט אחד לפחות: מה קרה, ומה עשיתם.", box); return; }
  if (STARTS.includes(joined)) { complain($("story-error"), "השלימו את המשפט במילים שלכם.", more ? $("ask-text") : box); return; }
  if (findings.length) { box.value = cleaned; asking(""); complain($("story-error"), "הורדנו מהטקסט פרט מזהה, כמו מייל או טלפון. בדקו ולחצו שוב.", box); return; }
  if (more) box.value = joined;
  S.text = joined;
  if (!MODEL) { alone(); return; }
  if (R.known(S, joined)) { R.openBranch(S, joined); asking(""); show("offer"); return; }
  busy(true);
  $("story-status").textContent = WAIT;
  const came = await askClaude(joined);
  if (!came) return;
  const { answer, fail } = came;
  busy(false); $("story-status").textContent = "";
  if (fail) { if (fail === "stopped") $("story-status").textContent = "עצרנו. הטקסט נשאר כאן."; else $("story-error").textContent = FAIL[fail] || FAIL.other; return; }
  if (answer.route === "ask") { askAgain(joined, answer.ask); return; }
  S.asks = 0; asking(""); R.openBranch(S, joined, answer);
  if (view === "story") show("offer"); else paintSteps();
}
/**
 * Asked once, the model's own question. Asked twice, the page stops looking for a past case and takes an idea instead:
 * whoever finished a course and has helped nobody yet must not hear the same request again and again.
 */
function askAgain(joined, question) {
  S.askedFor = joined; S.asks = (S.asks || 0) + 1;
  if (S.asks > 2) { asking(""); $("story-status").textContent = "מזה עוד לא מצאנו הצעה. אפשר להמשיך לבד, ומה שכתבתם יופיע שם."; $("story-alone").focus(); return; }
  asking(S.asks === 1 ? question : "ואם זה עוד לא קרה: מה הייתם רוצים לעשות בשביל מישהו שאתם מכירים?");
  $("starts").open = S.asks === 1;
  $("story-status").textContent = "חסר דבר אחד.";
  $("ask-text").focus();
}
/** The beginning of a sentence, for whoever does not know where to begin. They finish it. */
const STARTS = [...document.querySelectorAll("#starts button")].map((b) => b.dataset.start);
$("starts").addEventListener("click", (e) => {
  const b = e.target.closest("button"), to = $("ask").hidden ? $("story-text") : $("ask-text");
  if (!b || to.readOnly) return;
  const was = to.value.trim();
  to.value = (was && !STARTS.includes(was) ? was + "\n" : "") + b.dataset.start + " ";
  to.focus(); to.setSelectionRange(to.value.length, to.value.length);
  follow();
});
function alone() { S.text = $("story-text").value.trim(); R.openOwn(S, S.text); show("offer"); }
$("story-form").addEventListener("submit", submitStory);
$("story-stop").addEventListener("click", () => { sending?.abort(); $("story-go").focus(); });
$("story-alone").addEventListener("click", () => { sending?.abort(); alone(); });

/* ---------- 2. what to offer ---------- */
const BASIS = { shared: "עשיתם את זה יחד עם אחרים, וכך זה ייכתב בהודעה. בדקו שתוכלו לעשות את זה לבד.", new: "זה רעיון שעוד לא ניסיתם, וכך זה ייכתב בהודעה." };
/** Every part of the offer says where it came from, in words and not only in the shape of the dot beside it. */
const FROM = { yours: "המילים שלכם", read: "ניסוח של Claude", offered: "הצעה של Claude", guess: "ניחוש של Claude" };
const FIELDS = {
  gives: () => ["מה יש ללקוח בסוף?", "דבר אחד שאפשר לראות. למשל: טבלה שאומרת כמה להזמין מחר.", 2, 200],
  name: () => ["איך תקראו לזה בשיחה עם חבר?", "כמה מילים. למשל: טבלת הזמנות למסעדה.", 0, 80],
  deed: () => ["משפט אחד על מה שכבר עשיתם", "הוא יפתח את ההודעה. עוד לא עשיתם? השאירו ריק.", 2, 260],
  skill: () => ["מה עשיתם שאחרים היו מדלגים עליו?", "גם דבר קטן. למשל: לשאול מה לא ברור, לפני שמתחילים לבנות.", 2, 200],
  problem: () => [R.isIdea(S) ? "מה מציק להם היום?" : "מה הציק להם לפני שעזרתם?", "כתבו את זה כמו שהם היו מספרים.", 2, 200],
};
const offerField = (k) => { const [label, hint, rows, max] = FIELDS[k](); return field("o-" + k, label, { value: R.offer(S)[k], hint, rows, max, oninput: (v) => { R.editOffer(S, { [k]: v }); paintSteps(); } }); };
/** The fields of one correction. Giving it up puts back what was there, so nobody has to remember how it was. */
function fixing(fields, close) {
  const back = R.hold(S, fields);
  return h("div", { className: "fix" }, fields.map(offerField), h("div", { className: "act" }, go("לשמור", () => { R.tidy(S); close(); }), plain("ביטול", () => { back(); close(); })));
}
/**
 * From what was done to who may need it, one under the other. Each link can be corrected in its place.
 * settled(open) runs after every drawing, with the name of the link that is being corrected.
 */
function chainOf(settled, named) {
  const now = R.branch(S), list = h("ol", { className: now.seen ? "chain" : "chain fresh" });
  now.seen = true;
  const draw = (open = "", back = "") => {
    if (list.firstChild) list.classList.remove("fresh");
    const o = R.offer(S), idea = R.isIdea(S), deed = R.origin(S, "deed") === "yours" && R.branch(S).edits[o.id]?.deed || o.quote || o.deed;
    const item = (key, label, text, { note, fields = [key], quote = false, fix = "לתקן" } = {}) => {
      if (!text && open !== key) return null;
      const from = R.origin(S, key), id = "c-" + key, saving = open === key;
      return h("li", { className: key, "data-from": from }, h("div", { className: "k" }, h("h2", { id }, label), !saving && h("span", { className: from === "yours" ? "tag sr" : "tag" }, FROM[from]),
        !saving && fields.length > 0 && h("button", { type: "button", className: fix === "לתקן" ? "plain pen" : "plain", "data-fix": key, "aria-label": fix + ": " + label, onclick: () => draw(key) }, fix === "לתקן" ? pencil() : fix)),
        saving ? fixing(fields, () => draw("", key))
          : [h("p", { className: quote || from === "yours" ? "said" : "" }, quote || from === "yours" ? "״" + text.replace(/[.\s]+$/, "") + "״" : text.replace(/[.\s]+$/, "") + "."), note && h("p", { className: "mark" }, note)]);
    };
    list.replaceChildren(...[
      item("deed", idea ? "הרעיון שלכם" : "מה עשיתם", deed, { note: BASIS[idea ? "new" : o.basis === "shared" ? "shared" : ""], quote: true, fix: idea ? "כבר עשיתי את זה" : "לתקן" }),
      item("skill", "מה ידעתם לעשות", o.skill),
      item("problem", idea ? "הבעיה שזה יכול לפתור" : "הבעיה שפתרתם", o.problem),
      item("gives", "מה הלקוח מקבל", o.gives, { fields: named ? ["gives"] : ["name", "gives"] }),
    ].filter(Boolean));
    settled(open);
    if (open) list.querySelector("input,textarea").focus(); else if (back) list.querySelector("[data-fix=" + back + "]").focus();
  };
  return { list, draw };
}
/** Sends the story again with the correction under it, only on a press. Nothing on the screen changes until an answer is here. */
function recheck(freeze) {
  const note = status(), send = also("לבדוק מחדש לפי התיקון", check), stop = plain("לעצור", () => sending?.abort());
  const box = h("div", { className: "ask", hidden: true }, h("p", {}, "ההצעה והאנשים נכתבו לפני התיקון שלכם."), h("p", { className: "hint" }, "הסיפור יישלח שוב אל Claude, עם התיקון."), h("div", { className: "act" }, send, stop), note);
  stop.hidden = true;
  const wait = (on) => { checking = on; send.disabled = on; stop.hidden = !on; freeze(on); };
  async function check() {
    const text = R.corrected(S);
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
  return { box, paint: (open) => { box.hidden = !MODEL || !!open || !R.outdated(S); if (!box.hidden && !checking) note.textContent = ""; } };
}
function offerScreen() {
  const b = R.branch(S), options = b.result?.options || [], err = error("offer-error");
  const next = () => {
    if (!b.choice) { complain(err, "סמנו אחת מהאפשרויות.", $("options").querySelector("input")); return; }
    R.tidy(S);
    if (!R.offerReady(S)) { complain(err, "מלאו את השדה הזה כדי להמשיך.", ["o-gives", "o-name"].map($).find((x) => !x.value.trim())); return; }
    show("who");
  };
  const alone = () => ["gives", "name", "deed"].map(offerField);
  if (!options.length) { b.choice = "own"; return [head("מה אתם רוצים להציע?"), S.text && h("p", { className: "seen" }, h("span", {}, "כתבתם:"), S.text.length > 220 ? S.text.slice(0, 220).replace(/\s\S*$/, "") + "…" : S.text), ...alone(), err, main(go("הלאה", next)), sketchBox()]; }
  const undo = R.before(S) && h("p", { className: "mark" }, "כך זה נראה אחרי התיקון שלכם. ", plain("לחזור להצעה הקודמת", () => { const to = R.before(S); R.openBranch(S, to); S.text = $("story-text").value = to; show("offer", { push: false }); }));
  const title = h("span"), one = options.length === 1, act = [main(go(one ? "זה מתאים, הלאה" : "הלאה", next)), one && h("div", { className: "act" }, plain("זה לא זה. לספר על משהו אחר", () => show("story")))].filter(Boolean);
  // While something is being corrected, the one thing to press is "save".
  const held = new Set(), hold = (part, on) => { if (on) held.add(part); else held.delete(part); for (const x of act) x.hidden = held.size > 0; };
  const again = recheck((on) => { for (const x of $("view").querySelectorAll(".chain,.rename")) x.inert = on; if (!one) $("options").querySelectorAll("input").forEach((x) => { x.disabled = on; }); });
  const { list, draw } = chainOf((open) => { again.paint(open); hold("chain", open); title.textContent = R.offer(S).name; if (!open) paintSteps(); const row = list.closest("fieldset")?.querySelector("input:checked")?.parentElement.querySelector("strong"); if (row) row.textContent = R.offer(S).name; }, one);
  if (one) {
    b.choice = options[0].id; draw();
    // The name stands in the headline, so it is changed right beside it.
    const name = h("div", { className: "rename" }), shown = () => name.replaceChildren(pen("לשנות את השם", () => { name.replaceChildren(fixing(["name"], () => { shown(); hold("name", false); title.textContent = R.offer(S).name; paintSteps(); name.firstChild.focus(); })); hold("name", true); $("o-name").focus(); }));
    shown();
    const top = head("", R.isIdea(S) ? "את הרעיון אפשר להציע כך" : "אפשר להציע"); top.querySelector(".dot").before(title);
    return [h("div", { className: "titled" }, top, name), h("p", { className: "hint" }, "לא מדויק? העיפרון מתקן את השורה."), undo, list, again.box, err, ...act, sketchBox()];
  }
  const own = h("div", { className: "under" });
  const box = rows("options", "אפשרויות מהסיפור שלכם", [...options.map((o) => [o.id, b.edits[o.id]?.name || o.name, h("span", { className: "gives" }, (b.edits[o.id]?.gives || o.gives) + ".")]), ["own", "משהו אחר"]], b.choice, (v) => { b.choice = v; settle(); });
  function settle() {
    err.textContent = ""; list.remove(); own.remove();
    if (!b.choice) return;
    const row = box.querySelector("input[value=" + b.choice + "]").closest("label");
    if (b.choice === "own") { again.paint(); hold("chain", false); own.replaceChildren(...alone()); row.after(own); paintSteps(); } else { row.after(list); draw(); }
  }
  settle();
  return [head("מה תציעו?", "מהסיפור שלכם"), undo, box, again.box, err, ...act, sketchBox()];
}

/* ---------- 3. for whom ---------- */
function whoScreen() {
  const o = R.offer(S), p = R.pick(S), err = error("who-error"), over = "מציעים: " + o.name;
  const own = field("w-own", "מי הם?", { value: p.who, hint: "סוג של אנשים או עסקים. למשל: בעלי בתי קפה קטנים.", oninput: (v) => { R.setPick(S, { buyer: "own", who: v }); paintSteps(); }, max: 80 });
  const ownBox = h("div", { className: o.buyers.length ? "under" : "", hidden: o.buyers.length > 0 && p.buyer !== "own" }, own);
  if (!o.buyers.length) R.setPick(S, { buyer: "own" });
  const picked = (v) => { R.setPick(S, { buyer: v }); ownBox.hidden = v !== "own"; err.textContent = ""; paintSteps(); };
  const next = () => {
    if (!R.pick(S).buyer) { complain(err, "סמנו את מי שאתם מכירים הכי טוב.", $("buyers").querySelector("input")); return; }
    if (!R.audience(S)) { complain(err, "כתבו מי הם, בכמה מילים.", $("w-own")); return; }
    show("link");
  };
  return [head(o.buyers.length ? "מי מאלה הכי מוכר לכם?" : "למי זה יכול לעזור?", over),
    o.buyers.length ? rows("buyers", "מי מאלה הכי מוכר לכם?", [...o.buyers.map((x, i) => ["b" + i, x.who, x.moment && h("span", { className: "maybe" }, "אולי תשמעו: " + x.moment + (/[?]$/.test(x.moment) ? "" : "."))]), ["own", "מישהו אחר"]], p.buyer, picked) : null,
    ownBox, err, main(go("הלאה", next)), sketchBox()];
}
/** What each answer leads to is said once it is chosen. Before that the answers alone are enough to choose by. */
function linkScreen() {
  const o = R.offer(S), a = R.audience(S), err = error("link-error"), then = (text) => h("span", { className: "then" }, text);
  const next = () => { if (!R.link(S)) { complain(err, "סמנו תשובה אחת.", $("link").querySelector("input")); return; } show(R.link(S) === "asked" ? "price" : "message"); };
  return [head("יש לכם מישהו כזה שאפשר לכתוב לו?", "למי: " + a.who), a.decides && h("p", { className: "hint" }, "מי שמאשר שם תשלום: " + a.decides + "."),
    rows("link", "יש לכם מישהו כזה שאפשר לכתוב לו?", [
      ["know", "כן, ועוד לא דיברנו על זה", then("נכתוב לו שאלה אחת.")],
      !R.isJob(S) && ["asked", "כן, וכבר ביקשו ממני את זה", then("נכתוב הצעה עם היקף ומחיר.")],
      ["through", "לא, אבל מישהו יכול לחבר", then("נבקש היכרות.")],
      o.deed.trim() && ["past", "לא, אבל יש מי שכבר עזרתי לו", then("נשאל מה השתנה אצלו, ונבקש היכרות.")],
      ["group", "לא, ואין לי את מי לשאול", then("נכתוב שאלה לקבוצה שבה אנשים כאלה נמצאים.")],
    ].filter(Boolean), R.link(S), (v) => { R.setLink(S, v); err.textContent = ""; paintSteps(); }),
    err, main(go("לכתוב את ההודעה", next)), sketchBox()];
}

/* ---------- 4. the message ---------- */
const TO = { know: (w) => w, through: (w) => "מישהו שמכיר " + w, past: () => (R.offer(S).deed ? "מישהו שכבר עזרתם לו" : "מישהו שמכיר הרבה אנשים"), group: (w) => "קבוצה שיש בה " + w, asked: () => (S.told ? "מי שסיפר לכם מה קרה לו" : "מי שביקש את זה") };
function messageScreen() {
  const how = R.link(S), a = R.audience(S), sale = how === "asked", many = how === "group";
  const fit = () => { msg.style.height = "auto"; msg.style.height = msg.scrollHeight + 4 + "px"; };
  const msg = h("textarea", { id: "msg", value: R.message(S), rows: 8, maxLength: 2500, oninput: () => { R.editMessage(S, msg.value); refresh(false); } });
  const redo = plain("לחזור לנוסח המוצע", () => { R.resetMessage(S); refresh(); });
  const old = h("p", { className: "mark" }, "שיניתם פרט אחרי שערכתם את ההודעה, והיא לא התעדכנה.");
  const note = status(), err = error("msg-error");
  const refresh = (text = true) => { if (text) msg.value = R.message(S); redo.hidden = !R.edited(S); old.hidden = !R.stale(S); if (unsure) unsure.hidden = !R.message(S).includes(a.question); fit(); paintSteps(); };
  const ready = () => {
    const gap = sale && !R.edited(S) ? R.missing(S)[0] : "";
    if (gap === "ready") made.open = true;
    if (gap) { complain(err, { ready: "כתבו מה יהיה מוכן.", until: "כתבו עד מתי. מחיר בלי מועד קשה לקבל.", price: "כתבו סכום אחד." }[gap], $("p-" + gap)); return false; }
    err.textContent = "";
    return true;
  };
  // Before it goes out: is it clear, and when to send it. After: what came back. Never both at once.
  const sent = () => { after.hidden = false; came.hidden = mine.hidden = true; if (S.sent) { wa.className = "also"; wa.parentElement?.classList.remove("main"); back.className = "go"; if (check) check.hidden = true; if (!plan.open) plan.hidden = true; } };
  const setScope = (k) => (v) => { R.setScope(S, { [k]: v }); err.textContent = ""; refresh(); };
  const c = R.scope(S);
  // One thing leads here, the message. Above it only what is missing from it; what is already filled in opens on a press, below.
  const made = sale && h("details", { className: "later", open: !c.ready.trim() }, h("summary", {}, "לשנות עוד פרטים"), field("p-ready", "מה יהיה מוכן?", { value: c.ready, rows: 2, hint: "אם כל פרויקט יוצא אחרת, כתבו רק את החלק הראשון.", oninput: setScope("ready"), max: 220 }),
    h("label", { className: "row lone" }, h("input", { id: "p-again", type: "checkbox", checked: c.again, onchange: (e) => setScope("again")(e.target.checked) }), h("span", {}, "כבר עבדתי בשביל האדם הזה, לא צריך לספר לו מה עשיתי")));
  const blanks = !many && h("div", { className: "blanks" },
    field("m-person", "איך קוראים למי שתכתבו לו?", { value: S.person, hint: sale ? "" : how === "know" ? "עדיף מי שכבר סיפר שזה מציק לו. אפשר גם בלי שם." : "אפשר גם בלי שם.", oninput: (v) => { R.setPerson(S, v); refresh(); }, max: 40 }),
    sale && h("div", { className: "two" }, field("p-until", "מוכן עד מתי?", { value: c.until, placeholder: "למשל, יום חמישי", oninput: setScope("until"), max: 60 }), field("p-price", "מחיר בשקלים", { value: c.price, oninput: setScope("price"), max: 40, inputMode: "numeric" })),
    sale && h("details", {}, h("summary", {}, "לא יודעים כמה לבקש?"), h("p", {}, "העריכו כמה שעות זה ייקח, כולל תיקונים, וכמה אתם צריכים להרוויח בשעה. הכפילו, ואמרו סכום אחד לכל העבודה. אם כבר שילמו לכם על משהו דומה, התחילו משם.")));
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
  // After sending, the same way in stands higher, beside the reminder.
  const came = plain("כבר ענו לי", () => show("news"));
  const signs = h("details", { className: "later" }, h("summary", {}, "מה התשובה תגיד לכם"), unsure, h("dl", {}, sale
    ? [h("dt", {}, "כן, או בקשה לשנות משהו"), h("dd", {}, "אפשר לסכם היקף ולהתחיל."), h("dt", {}, "יקר לי, או שתיקה"), h("dd", {}, "שאלו איזה חלק הכי דחוף, והציעו רק אותו.")]
    : how === "know" || many ? [h("dt", {}, "סיפרו על מקרה שקרה להם"), h("dd", {}, "יש על מה לדבר. חזרו לכאן ונכתוב הצעה עם מחיר."), h("dt", {}, "אמרו רעיון יפה, בלי מקרה"), h("dd", {}, "זו מחמאה. עוד לא יודעים אם צריך את זה.")]
    : [h("dt", {}, "נתנו לכם שם"), h("dd", {}, "חזרו לכאן ונכתוב לאדם הזה שאלה אחת."), h("dt", {}, "לא עלה להם אף אחד"), h("dd", {}, "שאלו עוד אדם אחד, או בחרו אנשים אחרים.")]));
  const backNote = status(), mine = h("p", { className: "fine" }, many ? "ההודעה נשארת אצלכם." : "השם וההודעה נשארים אצלכם.");
  // Once it went out, the button that stands out is the next step, and the window moves to it.
  const back = also("מה ענו לכם?", () => show("news")), gone = () => { S.sent = true; sent(); note.scrollIntoView({ block: "center" }); };
  const after = h("section", { className: "part", hidden: true }, h("p", { className: "strong" }, "שלחתם? כשיענו, חזרו לכאן."), h("div", { className: "act" },
    back,
    remind(() => backNote),
    plain("להעתיק קישור לחזרה", keepLink(() => backNote))), backNote, signs);
  const wa = go("לפתוח בוואטסאפ", () => { if (!ready()) return; const u = R.waLink(msg.value); if (!u) { note.textContent = "ההודעה ארוכה מדי לקישור. העתיקו אותה."; return; } window.open(u, "_blank", "noopener"); note.textContent = "וואטסאפ נפתח עם ההודעה. שם בוחרים למי לשלוח."; gone(); });
  const bar = main(wa);
  if (S.sent) sent();
  queueMicrotask(() => refresh(false));
  return [head(sale ? "שלחו הצעה אחת, עם מחיר." : many ? "שלחו שאלה אחת, לקבוצה." : "שלחו הודעה אחת, לאדם אחד.", "למי: " + TO[how](a.who)),
    sale && h("p", { className: "hint" }, "מה שתמלאו ייכנס להודעה, במקום הנקודות."),
    many && h("p", { className: "hint" }, "קבוצה מקצועית, של היישוב או של הקורס. בדקו קודם שמותר לשאול שם."),
    blanks,
    h("div", { className: "field letter" }, h("label", { htmlFor: "msg" }, h("strong", {}, "ההודעה."), " שנו מה שלא נשמע כמוכם."), msg, old, redo), err,
    bar, h("div", { className: "act" }, plain("או להעתיק", async () => { if (!ready()) return; await copy(msg.value, note, "ההודעה הועתקה. הדביקו אותה בצ׳אט או במייל, ושלחו."); gone(); })), note, mine, after, made, check, plan, came];
}
const remind = (note) => plain("תזכורת ליומן, בעוד יומיים", async () => { const asked = R.audience(S)?.question; save(askFile({ from: plannedAt(S.day, S.time) || new Date(), person: R.link(S) === "group" ? "" : S.person, offer: R.offer(S).name, question: asked && R.message(S).includes(asked) ? asked : "", back: await backLink() }), "מצפן-מה-ענו.ics"); note().textContent = "הקובץ ירד. ביומן יהיה קישור שמחזיר לכאן."; });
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
    main(go("מה עכשיו", () => { if (!S.news) { complain(err, "סמנו תשובה אחת.", $("news").querySelector("input")); return; } show("result"); })), sentBox()];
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
    notsent: ["מה עצר אתכם?", "", "", () => [also("ההודעה לא נשמעת כמוני", () => { S.sent = false; show("message"); $("msg").focus(); }), also("אין לי למי לשלוח", others), also("לא עכשיו", () => { S.sent = false; show("message"); $("later").open = true; $("m-day").focus(); })]],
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
  S = R.fromLink(j); S.keep = S.sent = true;
  $("story-text").value = S.text;
  const at = R.reach(S);
  show(at === 3 ? "news" : at === 2 ? "who" : "offer", { push: false });
  history.replaceState({ view }, "", location.pathname + location.search + location.hash);
  follow();
}
if (!MODEL) { $("story-privacy").hidden = true; $("story-alone").hidden = true; }
busy(false);
if (location.hash.startsWith("#c=")) openLink(); else history.replaceState({ view: "story" }, "", location.pathname + location.search);
