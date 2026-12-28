import { inspectText } from "./privacy.js";
import { decodeJourney, encodeJourney } from "./resume-link.js";
import { askFile, plannedAt, sendFile } from "./road-calendar.js";
import * as R from "./road-state.js";

const $ = (id) => document.getElementById(id);
const query = new URLSearchParams(location.search);
// Links made for the earlier version keep opening it.
if (["ux", "aarrr", "measure", "atlas", "bridge", "demo", "gate", "history", "ownership", "remap", "research", "access"].some((k) => query.has(k))) location.replace("/classic.html" + location.search + location.hash);
const MODEL = query.get("model") !== "0";

let S = R.newState(), sending = null, view = "story";
const FAIL = {
  rate_limited: "הגעתם למספר הפעמים שאפשר לשלוח ביום אחד. אפשר למלא לבד עכשיו, או לחזור מחר.",
  budget: "Claude לא זמין יותר היום. אפשר למלא לבד עכשיו, או לחזור מחר.",
  not_connected: "Claude לא מחובר בגרסה הזאת. אפשר למלא לבד.",
  local_only: "Claude לא מחובר בגרסה הזאת. אפשר למלא לבד.",
  other: "לא הגיעה תשובה. מה שכתבתם נשאר כאן, ואפשר לנסות שוב.",
};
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
const head = (text) => h("h1", { id: "view-h", tabIndex: -1 }, text.replace(/[.?]$/, ""), h("i", { className: "dot" }, /\?$/.test(text) ? "?" : "."));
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
const said = (text) => h("span", { className: "said" }, "״" + text + "״");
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
  view = name;
  const step = R.STEPS.includes(name) ? name : "message";
  $("story").hidden = name !== "story";
  $("view").hidden = name === "story";
  if (name === "story") $("view").replaceChildren(); else $("view").replaceChildren(...SCREENS[name]().flat().filter(Boolean));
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
}
$("steps").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b && !b.disabled && b.dataset.step !== view) show(b.dataset.step); });
addEventListener("popstate", (e) => {
  if (!e.state && location.hash.startsWith("#c=")) { openLink(); return; }
  const want = e.state?.view || "story", at = R.STEPS.indexOf(R.STEPS.includes(want) ? want : "message");
  show(at <= R.reach(S) ? want : "story", { push: false });
});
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
  $("story-go").textContent = on ? "קורא את מה שכתבתם" : MODEL ? "למצוא מה להציע" : "להמשיך";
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
  $("story-status").textContent = "זה לוקח בדרך כלל 10 עד 20 שניות.";
  const run = (sending = new AbortController());
  let answer = null, fail = "";
  try {
    const res = await fetch("/api/value", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: joined, consent: true, kind: "road" }), signal: AbortSignal.any ? AbortSignal.any([run.signal, AbortSignal.timeout(58000)]) : run.signal });
    answer = await res.json();
    if (!res.ok) fail = FAIL[answer?.error] || FAIL.other;
  } catch { fail = run.signal.aborted ? "stopped" : FAIL.other; }
  if (sending !== run) return;
  sending = null; busy(false); $("story-status").textContent = "";
  if (fail) { if (fail === "stopped") $("story-status").textContent = "עצרנו. הטקסט נשאר כאן."; else $("story-error").textContent = fail; return; }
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
function offerFields() {
  const o = R.offer(S), set = (k) => (v) => { R.editOffer(S, { [k]: v }); paintSteps(); };
  return [
    field("o-name", "איך תקראו לזה בשיחה עם חבר?", { value: o.name, hint: "כמה מילים. למשל: טבלת הזמנות למסעדה.", oninput: set("name"), max: 80 }),
    field("o-gives", "מה יש ללקוח בסוף?", { value: o.gives, hint: "דבר אחד שאפשר לראות. למשל: טבלה שאומרת כמה להזמין מחר.", rows: 2, oninput: set("gives"), max: 200 }),
    field("o-deed", "משפט אחד על מה שכבר עשיתם", { value: o.deed, hint: "הוא יפתח את ההודעה. עוד לא עשיתם? השאירו ריק.", rows: 2, oninput: set("deed"), max: 260 }),
  ];
}
function offerScreen() {
  const b = R.branch(S), options = b.result?.options || [], err = error("offer-error"), fields = h("div", { hidden: true });
  const open = () => { fields.replaceChildren(...offerFields()); fields.hidden = false; };
  const next = () => {
    if (!b.choice) { complain(err, "סמנו אחת מהאפשרויות.", $("options").querySelector("input")); return; }
    if (!R.offerReady(S)) { if (fields.hidden) open(); const empty = ["o-name", "o-gives"].map($).find((x) => !x.value.trim()); complain(err, "מלאו את השדה הזה כדי להמשיך.", empty); return; }
    show("who");
  };
  if (!options.length) { b.choice = "own"; open(); return [head("מה אתם רוצים להציע?"), S.text && h("p", { className: "seen" }, h("span", {}, "כתבתם:"), S.text.length > 220 ? S.text.slice(0, 220).replace(/\s\S*$/, "") + "…" : S.text), fields, err, h("div", { className: "act" }, go("הלאה", next))]; }
  const seen = b.result.noticed && h("p", { className: "seen" }, h("span", {}, "פרט מהסיפור שקל לדלג עליו:"), b.result.noticed + ".");
  const detail = (o) => [h("span", {}, o.gives + "."), o.quote && h("span", { className: "said" }, "כתבתם: ״" + o.quote + "״"), BASIS[o.basis] && h("span", { className: "mark" }, BASIS[o.basis])];
  if (options.length === 1) {
    const o = options[0], shown = b.choice === o.id ? R.offer(S) : { ...o, ...(b.edits[o.id] || {}) };
    b.choice = o.id;
    const block = h("div", { className: "one" }, h("h2", {}, shown.name), detail(shown));
    const change = plain("לשנות את הניסוח", () => { open(); block.hidden = change.hidden = true; $("o-name").focus(); });
    return [head("את זה אפשר להציע."), block, change, fields, seen, err, h("div", { className: "act" }, go("זה מתאים, הלאה", next), plain("זה לא זה. לספר על משהו אחר", () => show("story")))];
  }
  const tools = h("div", { className: "under", hidden: !b.choice });
  const settle = () => {
    fields.hidden = true; tools.hidden = false; err.textContent = "";
    if (b.choice === "own") { tools.replaceChildren(fields); open(); } else tools.replaceChildren(plain("לשנות את הניסוח", () => { tools.replaceChildren(fields); open(); $("o-name").focus(); }));
    paintSteps();
  };
  if (b.choice) settle();
  return [head("מה מזה הייתם מציעים?"), seen,
    rows("options", "אפשרויות מהסיפור שלכם", [...options.map((o) => [o.id, (b.edits[o.id]?.name || o.name), ...detail({ ...o, ...(b.edits[o.id] || {}) })]), ["own", "משהו אחר", h("span", {}, "אכתוב לבד.")]], b.choice, (v) => { b.choice = v; settle(); }),
    tools, err, h("div", { className: "act" }, go("הלאה", next))];
}

/* ---------- 3. for whom ---------- */
const summary = () => h("p", { className: "sum" }, "מציעים: ", h("b", {}, R.offer(S).name));
function whoScreen() {
  const o = R.offer(S), b = R.branch(S), p = R.pick(S), err = error("who-error"), second = h("div");
  const own = field("w-own", "מי הם?", { value: p.who, hint: "סוג של אנשים או עסקים. למשל: בעלי בתי קפה קטנים.", oninput: (v) => { R.setPick(S, { buyer: "own", who: v }); paintSteps(); }, max: 80 });
  const drawLink = () => {
    const past = !!o.deed;
    second.replaceChildren(rows("link", "יש לכם מישהו כזה שאפשר לכתוב לו?", [
      ["know", "כן, ועוד לא דיברנו על זה", h("span", {}, "נכתוב לו שאלה אחת.")],
      !R.isJob(S) && ["asked", "כן, וכבר ביקשו ממני את זה", h("span", {}, "נכתוב הצעה עם היקף ומחיר.")],
      ["through", "לא, אבל מישהו יכול לחבר", h("span", {}, "נבקש היכרות.")],
      ["past", "עוד לא", h("span", {}, past ? "נתחיל ממי שכבר עזרתם לו." : "נתחיל ממישהו שמכיר הרבה אנשים.")],
    ].filter(Boolean), R.link(S), (v) => { R.setLink(S, v); err.textContent = ""; paintSteps(); }));
  };
  const picked = (v) => { R.setPick(S, { buyer: v }); ownBox.hidden = v !== "own"; err.textContent = ""; const first = !second.firstChild; drawLink(); paintSteps(); if (first) second.querySelector(".row").scrollIntoView({ block: "nearest" }); };
  const ownBox = h("div", { className: o.buyers.length ? "under" : "", hidden: o.buyers.length > 0 && p.buyer !== "own" }, own);
  if (!o.buyers.length) R.setPick(S, { buyer: "own" });
  if (R.pick(S).buyer) drawLink();
  const next = () => {
    if (!R.pick(S).buyer) { complain(err, "סמנו למי זה מתאים.", $("buyers").querySelector("input")); return; }
    if (!R.audience(S)) { complain(err, "כתבו מי הם, בכמה מילים.", $("w-own")); return; }
    if (!R.link(S)) { complain(err, "סמנו תשובה אחת.", $("link").querySelector("input")); return; }
    show(R.link(S) === "asked" ? "price" : "message");
  };
  return [head("למי זה יכול לעזור?"), summary(),
    o.buyers.length ? rows("buyers", "סמנו את מי שאתם מכירים הכי טוב", [...o.buyers.map((x, i) => ["b" + i, x.who, x.moment && said(x.moment)]), ["own", "מישהו אחר"]], p.buyer, picked, "אלה ניחושים לפי הסיפור. ניחשנו גם מה הם היו אומרים.") : null,
    ownBox, second, err, h("div", { className: "act" }, go("לכתוב את ההודעה", next))];
}

/* ---------- 4. the message ---------- */
const TO = { know: (w) => "מישהו אחד שאתם מכירים, מבין " + w, through: (w) => "מישהו שמכיר " + w, past: () => (R.offer(S).deed ? "מישהו שכבר עזרתם לו" : "מישהו שמכיר הרבה אנשים"), asked: () => (S.told ? "מי שסיפר לכם מה קרה לו" : "מי שביקש את זה") };
function messageScreen() {
  const how = R.link(S), a = R.audience(S), sale = how === "asked";
  const fit = () => { msg.style.height = "auto"; msg.style.height = msg.scrollHeight + 4 + "px"; };
  const msg = h("textarea", { id: "msg", value: R.message(S), rows: 8, maxLength: 2500, oninput: () => { R.editMessage(S, msg.value); refresh(false); } });
  const redo = plain("לחזור לנוסח המוצע", () => { R.resetMessage(S); refresh(); });
  const old = h("p", { className: "mark" }, "שיניתם פרט אחרי שערכתם את ההודעה, והיא לא התעדכנה.");
  const note = status(), err = error("msg-error");
  const refresh = (text = true) => { if (text) msg.value = R.message(S); redo.hidden = !R.edited(S); old.hidden = !R.stale(S); fit(); paintSteps(); };
  const ready = () => {
    const gap = sale && !R.edited(S) ? R.missing(S)[0] : "";
    if (gap) { complain(err, { ready: "כתבו מה יהיה מוכן.", until: "כתבו עד מתי. מחיר בלי מועד קשה לקבל.", price: "כתבו סכום אחד." }[gap], $("p-" + gap)); return false; }
    err.textContent = "";
    return true;
  };
  const sent = () => { after.hidden = false; };
  const setScope = (k) => (v) => { R.setScope(S, { [k]: v }); err.textContent = ""; refresh(); };
  const c = R.scope(S);
  const price = sale && h("div", {},
    field("p-ready", "מה יהיה מוכן?", { value: c.ready, rows: 2, hint: "אם כל פרויקט יוצא אחרת, כתבו רק את החלק הראשון.", oninput: setScope("ready"), max: 220 }),
    h("div", { className: "two" }, field("p-until", "עד מתי?", { value: c.until, oninput: setScope("until"), max: 60 }), field("p-price", "מחיר בשקלים", { value: c.price, oninput: setScope("price"), max: 40, inputMode: "numeric" })),
    h("details", {}, h("summary", {}, "לא יודעים כמה לבקש?"), h("p", {}, "העריכו כמה שעות זה ייקח, כולל תיקונים, וכמה אתם צריכים להרוויח בשעה. הכפילו, ואמרו סכום אחד לכל העבודה. אם כבר שילמו לכם על משהו דומה, התחילו משם.")));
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
  const signs = h("section", { className: "part" }, h("h2", {}, "מה התשובה תגיד לכם"), h("dl", {}, sale
    ? [h("dt", {}, "כן, או בקשה לשנות משהו"), h("dd", {}, "אפשר לסכם היקף ולהתחיל."), h("dt", {}, "יקר לי, או שתיקה"), h("dd", {}, "שאלו איזה חלק הכי דחוף, והציעו רק אותו.")]
    : how === "know" ? [h("dt", {}, "סיפרו על מקרה שקרה להם"), h("dd", {}, "יש על מה לדבר. חזרו לכאן ונכתוב הצעה עם מחיר."), h("dt", {}, "אמרו רעיון יפה, בלי מקרה"), h("dd", {}, "זו מחמאה. עוד לא יודעים אם צריך את זה.")]
    : [h("dt", {}, "נתנו לכם שם"), h("dd", {}, "חזרו לכאן ונכתוב לאדם הזה שאלה אחת."), h("dt", {}, "לא עלה להם אף אחד"), h("dd", {}, "שאלו עוד אדם אחד, או בחרו אנשים אחרים.")]));
  const backNote = status();
  const after = h("section", { className: "part", hidden: !S.sent }, h("h2", {}, "ואחרי ששלחתם"), h("div", { className: "act" },
    also("מה ענו לכם?", () => show("news")),
    remind(() => backNote),
    plain("להעתיק קישור לחזרה", keepLink(() => backNote))), backNote);
  queueMicrotask(() => refresh(false));
  const wa = go("לפתוח בוואטסאפ", () => { if (!ready()) return; const u = R.waLink(msg.value); if (!u) { note.textContent = "ההודעה ארוכה מדי לקישור. העתיקו אותה."; return; } window.open(u, "_blank", "noopener"); note.textContent = "וואטסאפ נפתח עם ההודעה. שם בוחרים למי לשלוח."; S.sent = true; sent(); });
  return [head(sale ? "הצעה אחת, עם מחיר." : "הודעה אחת, לאדם אחד."), h("p", { className: "sum" }, "למי: ", h("b", {}, TO[how](a.who))),
    price, field("m-person", "איך קוראים למי שתכתבו לו?", { value: S.person, hint: "השם לא נשלח אלינו.", oninput: (v) => { R.setPerson(S, v); refresh(); }, max: 40 }),
    h("div", { className: "field" }, h("label", { htmlFor: "msg" }, "ההודעה"), h("p", { className: "hint" }, "שנו מה שלא נשמע כמוכם."), msg, old, redo), err,
    h("div", { className: "act" }, wa, also("להעתיק", async () => { if (!ready()) return; await copy(msg.value, note, "ההודעה הועתקה."); S.sent = true; sent(); })), note, after, plan, signs];
}
const remind = (note) => plain("תזכורת ליומן, בעוד יומיים", async () => { save(askFile({ from: plannedAt(S.day, S.time) || new Date(), back: await backLink() }), "מצפן-מה-ענו.ics"); note().textContent = "הקובץ ירד. ביומן יהיה קישור שמחזיר לכאן."; });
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
  const list = how === "asked" ? SALE_NEWS : NEWS.filter(([k]) => (k === "name" ? how === "through" || how === "past" : k === "price" ? !R.isJob(S) : true));
  if (!list.some(([k]) => k === S.news)) S.news = "";
  return [head("מה ענו לכם?"), summary(), rows("news", "סמנו את מה שהכי קרוב", list, S.news, (v) => { S.news = v; err.textContent = ""; }), err,
    h("div", { className: "act" }, go("מה עכשיו", () => { if (!S.news) { complain(err, "סמנו תשובה אחת.", $("news").querySelector("input")); return; } show("result"); }))];
}
const another = () => { if (R.link(S) === "asked") R.setLink(S, "know"); R.setPerson(S, ""); S.sent = false; S.day = S.time = ""; show("message"); };
const others = () => show("who");
const toPrice = () => { S.told = S.news === "story"; S.sent = false; R.setLink(S, "asked"); show("price"); };
function resultScreen() {
  const sale = R.link(S) === "asked", job = R.isJob(S), note = status();
  const act = (...b) => h("div", { className: "act" }, ...b);
  const may = "תודה שסיפרת. אפשר לשלוח לך הצעה קצרה, עם מה שזה כולל וכמה זה עולה?", part = "איזה חלק מזה הכי דחוף לך עכשיו?", why = "תודה שאמרת. מה חסר בזה, או מה לא מתאים?", deal = R.agreed(S);
  const more = "תודה, זה עוזר לי. מתי בפעם האחרונה זה קרה אצלך, ומה עשית אז?";
  const R1 = {
    story: job ? ["יש על מה לדבר.", ["הם תיארו מקרה אמיתי. בקשו שיחה של רבע שעה, וספרו מה אתם עשיתם במקרה דומה."], () => act(go("לכתוב לעוד מישהו", another))]
      : ["יש על מה לדבר.", ["הם תיארו מקרה אמיתי, אז אפשר להציע לפתור אותו. עוד לא אמרו שישלמו. לפני ששולחים מחיר, שאלו אם הם רוצים לראות אותו:", may], () => act(go("לכתוב הצעה עם מחיר", toPrice), also("להעתיק את השאלה", () => copy(may, note, "השאלה הועתקה.")), plain("לשאול קודם עוד מישהו", another))],
    price: ["הגיע הזמן למחיר.", ["כתבו מה יהיה מוכן, עד מתי וכמה זה עולה. חלק ראשון קטן מספיק."], () => act(go("לכתוב הצעה עם מחיר", toPrice))],
    praise: ["זו מחמאה, ועוד אין מקרה.", ["שאלו שאלה אחת נוספת:", more], () => act(go("להעתיק את השאלה", () => copy(more, note, "השאלה הועתקה.")), plain("לכתוב לעוד מישהו", another))],
    name: ["עכשיו כותבים לאדם הזה.", ["אותה הצעה, והפעם שאלה אחת ישירות למי שזה קורה לו. ספרו מי חיבר ביניכם."], () => act(go("לכתוב לו", () => { R.setLink(S, "know"); another(); }))],
    notus: ["תשובה אחת, וכבר יודעים יותר.", ["אדם אחד עוד לא מייצג את כולם. אם גם השני יגיד שזה לא קורה לו, חפשו אנשים אחרים."], () => act(go("לשאול עוד מישהו", another), plain("לבחור אנשים אחרים", others))],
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
  return [head(title), ...lines.map((x) => h("p", { className: [more, may, part, why, deal].includes(x) ? "said seen" : "lead" }, x)), buttons(), note];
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
