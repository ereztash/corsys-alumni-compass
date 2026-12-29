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
const TITLES = { story: "מה אפשר להציע, ולמי", offer: "מה להציע", who: "למי", message: "ההודעה", news: "מה ענו", result: "מה עכשיו", price: "הצעה עם מחיר" };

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
const status = () => h("p", { className: "status", role: "status" });
const error = (id) => h("p", { className: "error", id, role: "alert" });
function field(id, label, { hint, value = "", rows, type = "text", oninput, max = 200, ...rest } = {}) {
  const props = { id, value, oninput: (e) => { e.target.removeAttribute("aria-invalid"); e.target.closest(".field").querySelector(".error")?.replaceChildren(); oninput?.(e.target.value); }, maxLength: type === "text" ? max : undefined, "aria-describedby": hint ? id + "-hint" : undefined, autocomplete: "off", ...rest };
  return h("div", { className: "field" }, h("label", { htmlFor: id }, label), hint && h("p", { className: "hint", id: id + "-hint" }, hint), rows ? h("textarea", { ...props, rows }) : h("input", { ...props, type }));
}
function rows(name, legend, items, current, onpick, hint) {
  return h("fieldset", { id: name }, h("legend", {}, legend), hint && h("p", { className: "hint" }, hint),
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
}
function save(text, name) { const url = URL.createObjectURL(new Blob([text], { type: "text/calendar;charset=utf-8" })); const a = h("a", { href: url, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000); }
async function copy(text, note, done) {
  try { await navigator.clipboard.writeText(text); note.textContent = done; }
  catch { const t = h("textarea", { value: text, readOnly: true, rows: 3, "aria-label": "טקסט להעתקה" }); note.textContent = "הדפדפן לא נתן להעתיק. סמנו והעתיקו מכאן:"; note.after(t); t.select(); }
}
const backLink = async () => location.origin + "/" + (await encodeJourney(R.toLink(S)));

/* ---------- moving between steps ---------- */
const SCREENS = { offer: offerScreen, who: whoScreen, message: messageScreen, price: messageScreen, news: newsScreen, result: resultScreen };
function show(name, { push = true, focus = true } = {}) {
  if (checking && name !== "offer") sending?.abort();
  view = name;
  const step = R.STEPS.includes(name) ? name : "message";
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
function paintSteps(step = R.STEPS.includes(view) ? view : "message") {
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
  const want = e.state?.view || "story", at = R.STEPS.indexOf(R.STEPS.includes(want) ? want : "message");
  show(at <= R.reach(S) ? want : "story", { push: false });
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
const FROM = { yours: "המילים שלכם", read: "כך הבנו", offered: "הצעה שלנו", guess: "ניחוש" };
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
      return h("li", { className: key, "data-from": from }, h("div", { className: "k" }, h("h2", { id }, label), !saving && h("span", { className: "tag" }, FROM[from]),
        !saving && fields.length > 0 && h("button", { type: "button", className: "plain", "data-fix": key, "aria-label": fix + ": " + label, onclick: () => draw(key) }, fix)),
        saving ? fixing(fields, () => draw("", key))
          : [h("p", { className: quote || from === "yours" ? "said" : "" }, quote || from === "yours" ? "״" + text.replace(/[.\s]+$/, "") + "״" : text.replace(/[.\s]+$/, "") + "."), note && h("p", { className: "mark" }, note)]);
    };
    list.replaceChildren(...[
      item("deed", idea ? "הרעיון שלכם" : "מה עשיתם", deed, { note: BASIS[idea ? "new" : o.basis === "shared" ? "shared" : ""], quote: true, fix: idea ? "כבר עשיתי את זה" : "לתקן" }),
      item("skill", "מה ידעתם לעשות", o.skill),
      item("problem", idea ? "איזו בעיה זה יכול לפתור" : "איזו בעיה זה פתר", o.problem),
      item("gives", "מה הלקוח מקבל", o.gives, { fields: named ? ["gives"] : ["name", "gives"] }),
      item("who", "למי זה יכול לעזור", o.buyers.map((b) => b.who).join(", "), { note: "בשלב הבא תבחרו למי לכתוב.", fields: [] }),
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
  if (!options.length) { b.choice = "own"; return [head("מה אתם רוצים להציע?"), S.text && h("p", { className: "seen" }, h("span", {}, "כתבתם:"), S.text.length > 220 ? S.text.slice(0, 220).replace(/\s\S*$/, "") + "…" : S.text), ...alone(), err, h("div", { className: "act" }, go("הלאה", next)), sketchBox()]; }
  const undo = R.before(S) && h("p", { className: "mark" }, "כך זה נראה אחרי התיקון שלכם. ", plain("לחזור להצעה הקודמת", () => { const to = R.before(S); R.openBranch(S, to); S.text = $("story-text").value = to; show("offer", { push: false }); }));
  const title = h("span"), one = options.length === 1, act = h("div", { className: "act" }, go(one ? "זה מתאים, הלאה" : "הלאה", next), one && plain("זה לא זה. לספר על משהו אחר", () => show("story")));
  // While something is being corrected, the one thing to press is "save".
  const held = new Set(), hold = (part, on) => { if (on) held.add(part); else held.delete(part); act.hidden = held.size > 0; };
  const again = recheck((on) => { for (const x of $("view").querySelectorAll(".chain,.rename")) x.inert = on; if (!one) $("options").querySelectorAll("input").forEach((x) => { x.disabled = on; }); });
  const { list, draw } = chainOf((open) => { again.paint(open); hold("chain", open); title.textContent = R.offer(S).name; if (!open) paintSteps(); const row = list.closest("fieldset")?.querySelector("input:checked")?.parentElement.querySelector("strong"); if (row) row.textContent = R.offer(S).name; }, one);
  if (one) {
    b.choice = options[0].id; draw();
    // The name stands in the headline, so it is changed right under it.
    const name = h("div", { className: "rename" }), shown = () => name.replaceChildren(plain("לשנות את השם", () => { name.replaceChildren(fixing(["name"], () => { shown(); hold("name", false); title.textContent = R.offer(S).name; paintSteps(); name.firstChild.focus(); })); hold("name", true); $("o-name").focus(); }));
    shown();
    const top = head("", R.isIdea(S) ? "הרעיון שלכם, כמו שאפשר להציע אותו" : "את זה אפשר להציע"); top.querySelector(".dot").before(title);
    return [top, name, h("p", { className: "lead" }, R.isIdea(S) ? "כך הבנו אותו. מה שלא מדויק, תקנו." : "כך הגענו לזה מהסיפור שלכם. מה שלא מדויק, תקנו."), undo, list, again.box, err, act, sketchBox()];
  }
  const own = h("div", { className: "under" });
  const box = rows("options", "אפשרויות מהסיפור שלכם", [...options.map((o) => [o.id, b.edits[o.id]?.name || o.name, h("span", { className: "gives" }, (b.edits[o.id]?.gives || o.gives) + ".")]), ["own", "משהו אחר", h("span", {}, "אכתוב לבד.")]], b.choice, (v) => { b.choice = v; settle(); }, "בחרו אחת, ותראו איך הגענו אליה.");
  function settle() {
    err.textContent = ""; list.remove(); own.remove();
    if (!b.choice) return;
    const row = box.querySelector("input[value=" + b.choice + "]").closest("label");
    if (b.choice === "own") { again.paint(); hold("chain", false); own.replaceChildren(...alone()); row.after(own); paintSteps(); } else { row.after(list); draw(); }
  }
  settle();
  return [head("מה מזה הייתם מציעים?"), undo, box, again.box, err, act, sketchBox()];
}

/* ---------- 3. for whom ---------- */
const summary = () => h("p", { className: "sum" }, "ההצעה שלכם: ", h("b", {}, R.offer(S).name));
function whoScreen() {
  const o = R.offer(S), p = R.pick(S), err = error("who-error"), second = h("div");
  const own = field("w-own", "מי הם?", { value: p.who, hint: "סוג של אנשים או עסקים. למשל: בעלי בתי קפה קטנים.", oninput: (v) => { R.setPick(S, { buyer: "own", who: v }); paintSteps(); }, max: 80 });
  const drawLink = () => {
    second.replaceChildren(rows("link", "יש לכם מישהו כזה שאפשר לכתוב לו?", [
      ["know", "כן, ועוד לא דיברנו על זה", h("span", {}, "נכתוב לו שאלה אחת.")],
      !R.isJob(S) && ["asked", "כן, וכבר ביקשו ממני את זה", h("span", {}, "נכתוב הצעה עם היקף ומחיר.")],
      ["through", "לא, אבל מישהו יכול לחבר", h("span", {}, "נבקש היכרות.")],
      o.deed.trim() && ["past", "לא, אבל יש מי שכבר עזרתי לו", h("span", {}, "נשאל מה השתנה אצלו, ונבקש היכרות.")],
      ["group", "לא, ואין לי את מי לשאול", h("span", {}, "נכתוב שאלה לקבוצה שבה אנשים כאלה נמצאים.")],
    ].filter(Boolean), R.link(S), (v) => { R.setLink(S, v); err.textContent = ""; paintSteps(); }, "מכירים כמה? התחילו ממי שכבר סיפר לכם שזה מציק לו."));
  };
  const picked = (v) => { R.setPick(S, { buyer: v }); ownBox.hidden = v !== "own"; err.textContent = ""; const first = !second.firstChild; drawLink(); paintSteps(); if (first) second.querySelector(".row").scrollIntoView({ block: "nearest" }); };
  const ownBox = h("div", { className: o.buyers.length ? "under" : "", hidden: o.buyers.length > 0 && p.buyer !== "own" }, own);
  if (!o.buyers.length) R.setPick(S, { buyer: "own" });
  if (R.pick(S).buyer) drawLink();
  const next = () => {
    if (!R.pick(S).buyer) { complain(err, "סמנו את מי שאתם מכירים הכי טוב.", $("buyers").querySelector("input")); return; }
    if (!R.audience(S)) { complain(err, "כתבו מי הם, בכמה מילים.", $("w-own")); return; }
    if (!R.link(S)) { complain(err, "סמנו תשובה אחת.", $("link").querySelector("input")); return; }
    show(R.link(S) === "asked" ? "price" : "message");
  };
  return [head("למי זה יכול לעזור?"), summary(),
    o.buyers.length ? rows("buyers", "את מי מאלה אתם מכירים הכי טוב?", [...o.buyers.map((x, i) => ["b" + i, x.who, x.moment && h("span", { className: "maybe" }, "אולי יגידו: " + x.moment + (/[?]$/.test(x.moment) ? "" : ".")), x.decides && h("span", { className: "mark" }, "מי שמאשר שם תשלום: " + x.decides + ".")]), ["own", "מישהו אחר"]], p.buyer, picked, "ניחשנו אותם לפי הסיפור. עוד לא שאלנו אף אחד.") : null,
    ownBox, second, err, h("div", { className: "act" }, go("לכתוב את ההודעה", next)), sketchBox()];
}

/* ---------- 4. the message ---------- */
const TO = { know: (w) => [h("b", {}, w), ". התחילו מאדם אחד שאתם מכירים."], through: (w) => "מישהו שמכיר " + w, past: () => (R.offer(S).deed ? "מישהו שכבר עזרתם לו" : "מישהו שמכיר הרבה אנשים"), group: (w) => "קבוצה שיש בה " + w, asked: () => (S.told ? "מי שסיפר לכם מה קרה לו" : "מי שביקש את זה") };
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
  const sent = () => { after.hidden = false; came.hidden = true; };
  const setScope = (k) => (v) => { R.setScope(S, { [k]: v }); err.textContent = ""; refresh(); };
  const c = R.scope(S);
  // One thing leads here, the message. Above it only what is missing from it; what is already filled in opens on a press, below.
  const made = sale && h("details", { className: "later", open: !c.ready.trim() }, h("summary", {}, "לשנות מה יהיה מוכן"), field("p-ready", "מה יהיה מוכן?", { value: c.ready, rows: 2, hint: "אם כל פרויקט יוצא אחרת, כתבו רק את החלק הראשון.", oninput: setScope("ready"), max: 220 }));
  const blanks = !many && h("div", { className: "blanks" },
    field("m-person", "איך קוראים למי שתכתבו לו?", { value: S.person, oninput: (v) => { R.setPerson(S, v); refresh(); }, max: 40 }),
    sale && h("label", { className: "row lone" }, h("input", { id: "p-again", type: "checkbox", checked: c.again, onchange: (e) => setScope("again")(e.target.checked) }), h("span", {}, "כבר עבדתי בשביל האדם הזה")),
    sale && h("div", { className: "two" }, field("p-until", "עד מתי?", { value: c.until, oninput: setScope("until"), max: 60 }), field("p-price", "מחיר בשקלים", { value: c.price, oninput: setScope("price"), max: 40, inputMode: "numeric" })),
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
  const check = !sale && h("details", { className: "later" }, h("summary", {}, "לא בטוחים שההודעה ברורה?"), h("p", {}, "הראו את ההודעה קודם למישהו קרוב, ושאלו רק: ״" + clear + "״ אם התשובה רחוקה ממה שהתכוונתם, שנו את המשפט הראשון."), plain("להעתיק את השאלה", () => copy(clear, clearNote, "השאלה הועתקה.")), clearNote);
  // The open guess is named only while the message still holds the question that checks it.
  const unsure = !sale && a.assumes && h("p", { className: "seen" }, h("span", {}, "מה עוד לא יודעים על " + a.who + ":"), "אם " + a.assumes + ". השאלה שבהודעה בודקת את זה.");
  // After sending, the same way in stands higher, beside the reminder.
  const came = plain("כבר ענו לי", () => show("news")); came.hidden = !!S.sent;
  const signs = h("aside", { className: "side", "aria-labelledby": "signs-h" }, h("h2", { id: "signs-h" }, "מה התשובה תגיד לכם"), unsure, h("dl", {}, sale
    ? [h("dt", {}, "כן, או בקשה לשנות משהו"), h("dd", {}, "אפשר לסכם היקף ולהתחיל."), h("dt", {}, "יקר לי, או שתיקה"), h("dd", {}, "שאלו איזה חלק הכי דחוף, והציעו רק אותו.")]
    : how === "know" || many ? [h("dt", {}, "סיפרו על מקרה שקרה להם"), h("dd", {}, "יש על מה לדבר. חזרו לכאן ונכתוב הצעה עם מחיר."), h("dt", {}, "אמרו רעיון יפה, בלי מקרה"), h("dd", {}, "זו מחמאה. עוד לא יודעים אם צריך את זה.")]
    : [h("dt", {}, "נתנו לכם שם"), h("dd", {}, "חזרו לכאן ונכתוב לאדם הזה שאלה אחת."), h("dt", {}, "לא עלה להם אף אחד"), h("dd", {}, "שאלו עוד אדם אחד, או בחרו אנשים אחרים.")]), came);
  const backNote = status();
  const after = h("section", { className: "part", hidden: !S.sent }, h("h2", {}, "ואחרי ששלחתם"), h("div", { className: "act" },
    also("מה ענו לכם?", () => show("news")),
    remind(() => backNote),
    plain("להעתיק קישור לחזרה", keepLink(() => backNote))), backNote);
  queueMicrotask(() => refresh(false));
  const wa = go("לפתוח בוואטסאפ", () => { if (!ready()) return; const u = R.waLink(msg.value); if (!u) { note.textContent = "ההודעה ארוכה מדי לקישור. העתיקו אותה."; return; } window.open(u, "_blank", "noopener"); note.textContent = "וואטסאפ נפתח עם ההודעה. שם בוחרים למי לשלוח."; S.sent = true; sent(); });
  return [head(sale ? "הצעה אחת, עם מחיר." : many ? "שאלה אחת, לקבוצה." : "הודעה אחת, לאדם אחד."), h("p", { className: "sum" }, "למי: ", how === "know" ? TO.know(a.who) : h("b", {}, TO[how](a.who))),
    many && h("p", { className: "hint" }, "קבוצה מקצועית, של היישוב או של הקורס. בדקו קודם שמותר לשאול שם."),
    blanks,
    h("div", { className: "field letter" }, h("label", { htmlFor: "msg" }, "ההודעה"), h("p", { className: "hint" }, "שנו מה שלא נשמע כמוכם."), msg, old, redo), err,
    h("div", { className: "act" }, wa, plain("להעתיק", async () => { if (!ready()) return; await copy(msg.value, note, "ההודעה הועתקה."); S.sent = true; sent(); })), note, h("p", { className: "fine" }, "מה שכתוב כאן לא נשלח אלינו."), after, made, check, plan, signs];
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
const NEWS = [["story", "סיפרו על מקרה שקרה להם"], ["price", "שאלו כמה זה עולה, או ביקשו את זה"], ["praise", "אמרו שזה רעיון יפה, ולא סיפרו על מקרה"], ["name", "נתנו לי שם של מישהו"], ["notus", "זה לא קורה אצלם"], ["silence", "עוד לא ענו"], ["notsent", "עוד לא שלחתי"], ["stop", "החלטתי לעצור"]];
/** After a price the answers are different ones. */
const SALE_NEWS = [["yes", "הסכימו"], ["change", "רוצים, עם שינוי"], ["dear", "אמרו שזה יקר"], ["no", "אמרו שזה לא מתאים להם"], ...NEWS.slice(-3)];
function newsScreen() {
  const err = error("news-error"), how = R.link(S);
  const list = how === "asked" ? SALE_NEWS : NEWS.filter(([k]) => (k === "name" ? ["through", "past", "group"].includes(how) : k === "price" ? !R.isJob(S) : true));
  if (!list.some(([k]) => k === S.news)) S.news = "";
  const asked = R.audience(S)?.question;
  return [head("מה ענו לכם?"), summary(), asked && R.message(S).includes(asked) && h("p", { className: "sum" }, "שאלתם: ", h("b", {}, "״" + asked + "״")), rows("news", "סמנו את מה שהכי קרוב", list, S.news, (v) => { S.news = v; err.textContent = ""; }), err,
    h("div", { className: "act" }, go("מה עכשיו", () => { if (!S.news) { complain(err, "סמנו תשובה אחת.", $("news").querySelector("input")); return; } show("result"); })), sentBox()];
}
/** After a group the next step is one person, so the first thing to say is who. */
const another = () => { if (R.link(S) === "group") { S.sent = false; show("who"); return; } if (R.link(S) === "asked") R.setLink(S, "know"); R.setPerson(S, ""); S.sent = false; S.day = S.time = ""; show("message"); };
const others = () => show("who");
const toPrice = () => { S.told = S.news === "story"; S.sent = false; R.setLink(S, "asked"); show("price"); };
function resultScreen() {
  const sale = R.link(S) === "asked", job = R.isJob(S), note = status();
  const act = (...b) => h("div", { className: "act" }, ...b);
  const may = "תודה שסיפרת. אפשר לשלוח לך הצעה קצרה, עם מה שזה כולל וכמה זה עולה?", part = "איזה חלק מזה הכי דחוף לך עכשיו?", why = "תודה שאמרת. מה חסר בזה, או מה לא מתאים?", deal = R.agreed(S);
  // What came back is compared with what was guessed, and only when the guess was really asked about.
  const asked = R.audience(S), guess = asked?.assumes && R.message(S).includes(asked.question) ? asked.assumes : "";
  const differ = S.news === "story" && guess && h("section", { className: "part" }, h("h2", {}, "סיפרו משהו אחר ממה שניחשנו?"), h("p", {}, "ניחשנו ש" + guess + ". מה שהם סיפרו שווה יותר."), also("לשנות את ההצעה לפי מה שסיפרו", () => show("offer")));
  const more = "תודה, זה עוזר לי. מתי בפעם האחרונה זה קרה אצלך, ומה עשית אז?";
  const R1 = {
    story: job ? ["יש על מה לדבר.", ["הם תיארו מקרה אמיתי. בקשו שיחה של רבע שעה, וספרו מה אתם עשיתם במקרה דומה."], () => act(go("לכתוב לעוד מישהו", another))]
      : ["יש על מה לדבר.", ["הם תיארו מקרה אמיתי, אז אפשר להציע לפתור אותו. עוד לא אמרו שישלמו. לפני ששולחים מחיר, שאלו אם הם רוצים לראות אותו:", may], () => act(go("לכתוב הצעה עם מחיר", toPrice), also("להעתיק את השאלה", () => copy(may, note, "השאלה הועתקה.")), plain("לשאול קודם עוד מישהו", another))],
    price: ["הגיע הזמן למחיר.", ["כתבו מה יהיה מוכן, עד מתי וכמה זה עולה. חלק ראשון קטן מספיק."], () => act(go("לכתוב הצעה עם מחיר", toPrice))],
    praise: ["זו מחמאה, ועוד אין מקרה.", ["שאלו שאלה אחת נוספת:", more], () => act(go("להעתיק את השאלה", () => copy(more, note, "השאלה הועתקה.")), plain("לכתוב לעוד מישהו", another))],
    name: ["עכשיו כותבים לאדם הזה.", ["אותה הצעה, והפעם שאלה אחת ישירות למי שזה קורה לו. ספרו מי חיבר ביניכם."], () => act(go("לכתוב לו", () => { R.setLink(S, "know"); another(); }))],
    notus: ["תשובה אחת, וכבר יודעים יותר.", [(guess ? "ניחשנו ש" + guess + ", וכאן זה לא כך. " : "") + "אדם אחד עוד לא מייצג את כולם. אם גם השני יגיד שזה לא קורה לו, חפשו אנשים אחרים."], () => act(go("לשאול עוד מישהו", another), plain("לבחור אנשים אחרים", others))],
    silence: ["שקט הוא עוד לא תשובה.", ["תנו לזה יומיים מיום השליחה. בינתיים כתבו לעוד אדם אחד."], () => act(go("לכתוב לעוד מישהו", another), remind(() => note))],
    notsent: ["מה עצר אתכם?", ["בחרו את מה שהכי קרוב."], () => act(also("ההודעה לא נשמעת כמוני", () => { show("message"); $("msg").focus(); }), also("אין לי למי לשלוח", others), also("לא עכשיו", () => { show("message"); $("later").open = true; $("m-day").focus(); }))],
    stop: ["גם זו החלטה.", ["אם שאלתם וראיתם שלא צריכים את זה, גיליתם את זה לפני שבניתם. הסיפור הבא יכול להוביל למקום אחר."], () => act(go("לספר על פעם אחרת", () => { $("story-text").value = ""; show("story"); }))],
  };
  if (sale) Object.assign(R1, {
    yes: ["סיכמתם.", ["שלחו להם את מה שסוכם, כדי שתתחילו מאותו מקום:", deal], () => act(go("להעתיק את הסיכום", () => copy(deal, note, "הסיכום הועתק.")))],
    change: ["הם רוצים את זה.", ["שנו את ההיקף, את המועד או את המחיר, ושלחו שוב. אם המחיר יורד, גם העבודה צריכה לרדת."], () => act(go("לשנות את ההצעה", () => show("price")))],
    dear: ["אפשר להתחיל מחלק אחד.", ["שאלו אותם:", part], () => act(go("להעתיק את השאלה", () => copy(part, note, "השאלה הועתקה.")), also("להציע רק חלק", () => show("price")))],
    no: ["כדאי לדעת למה.", ["שאלו אותם:", why], () => act(go("להעתיק את השאלה", () => copy(why, note, "השאלה הועתקה.")), plain("לכתוב לעוד מישהו", another))],
    silence: ["שקט הוא עוד לא תשובה.", ["תנו לזה יומיים מיום השליחה, ואז שאלו איזה חלק הכי דחוף להם. הציעו רק אותו."], () => act(go("לשנות את ההצעה", () => show("price")), remind(() => note))],
  });
  const [title, lines, buttons] = R1[S.news];
  return [head(title), ...lines.map((x) => h("p", { className: [more, may, part, why, deal].includes(x) ? "said seen" : "lead" }, x)), buttons(), note, differ, sentBox()];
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
