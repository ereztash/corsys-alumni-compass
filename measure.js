// Measured pilot: an observer next to app.js, never inside it. It reads the page and sends closed codes only.
// Active only when the address has ?measure=1 (real visitors) or ?measure=test (synthetic runs).
// Without that flag this file does nothing at all: no element, no listener, no request.
// Any failure here is swallowed: measurement may stop, the tool must keep working.
// Consent can be withdrawn at any step (the stop button at the bottom, or the box on the first screen):
// from then on nothing is kept or sent until the box is ticked again.
import { FAMILIES, LIMITS, flagsFrom } from "./measure-codes.js";

const CONSENT_TEXT = "מסכים/ה לשליחת סוגי הצעדים בכלי לשיפור שלו: בלי הטקסט שכתבתם, בלי שם ובלי מזהה קבוע.";
// Shown at the bottom of every screen while measurement is on, so consent can be withdrawn at any step.
export const ACTIVE_TEXT = "המדידה פעילה.";
export const STOP_LABEL = "להפסיק את המדידה";
export const STOPPED_TEXT = "המדידה הופסקה. לא יישלח דבר נוסף.";

// Exact button labels in app.js, mapped to closed codes. test/measure.test.mjs checks every label still exists.
export const LABELS = new Map([
 ["זה כיוון שאני רוצה לבדוק", ["gate", "confirmed"]],
 ["כן, יש לי ניסיון רלוונטי שאוכל לספר עליו", ["gate", "support_grounded"]],
 ["אני רוצה קודם להבין מה הלקוח צריך", ["gate", "support_explore"]],
 ["אני רוצה קודם לנסות להכין דוגמה", ["gate", "support_practice"]],
 ["זה לא מתאר את מה שעשיתי", ["ownership", "reject"]],
 ["להגדיר בעצמי", ["remap", "manual"]],
 ["אני מכיר/ה אדם מהקהל שיכול לדבר איתי", ["access", "direct"]],
 ["אני מכיר/ה מישהו שיכול לחבר אותי", ["access", "intro"]],
 ["עדיין אין לי אדם מתאים", ["access", "none"]],
 ["אין לי עדיין קהל", ["access", "none"]],
 ["עדיין אין לי עדות שהבעיה קיימת אצל קונה", ["demand", "unknown"]],
 ["אני מכיר/ה אנשים שחווים את הבעיה", ["demand", "known"]],
 ["כבר ביקשו ממני עזרה בעניין", ["demand", "asked"]],
 ["מישהו כבר שילם לי על עבודה דומה", ["demand", "paid"]],
 ["העתקת טיוטה", ["copy", "draft"]],
 ["העתקת סטטוס לקהילה", ["copy", "status"]],
 ["להעתיק את הצעד הבא", ["copy", "next"]],
 ["עדיין תקוע/ה בשלב הזה", ["field", "blocked"]],
 ["בדקתי דוגמה קטנה בעצמי", ["field", "practice_done"]],
 ["מצאתי אדם שיכול לעזור להגיע לקונה", ["field", "contact_found"]],
 ["מצאתי אדם שיכול לחבר אותי", ["field", "contact_found"]],
 ["בחרתי אדם מסוים לפנייה", ["field", "contact_found"]],
 ["שלחתי בקשת היכרות בפועל", ["field", "intro_sent"]],
 ["הכנתי טיוטה, עדיין לא שלחתי", ["field", "draft"]],
 ["שלחתי פנייה בפועל", ["field", "sent"]],
 ["לבטל את הדיווח ולחזור לבדיקה הרגילה", ["prior_action", "cleared"]],
]);
export const EXAMPLE_LABELS = ["לנסות את הדוגמה", "לנסות עם דוגמה"];
export const PERSONAL_LABELS = ["לגלות כיוונים מהניסיון שלי", "לנתח מקומית, ללא שליחה", "להמשיך מקומית בלי שליחה", "לנתח עם Claude", "לבדוק את הערך שכבר יצרתי בעזרת Claude", "אישור ושליחה ל-Claude"];
export const REMAP_USE = "להשתמש בטיוטה הזאת";
export const REMAP_TEMPLATE_MARK = "דוגמה מתוך מילון הכיוונים";
export const PRIOR_SAVE = "לעדכן לפי הפנייה שכבר ביצעתי";
export const NEXT_HEADING = "הצעד הבא שלכם";
export const FOCUS_PRACTICE = "בדיקת יכולת לפני פנייה";
export const FOCUS_REVIEW = "בירור תוצאה לפני פנייה נוספת";
// The next step sentence starts with one of these; the sentence itself is never sent.
export const ACTION_PREFIXES = [
 ["בחרו אדם אחד שכבר נעזר", "locate"],
 ["בחרו אדם אחד שמכיר את הקהל", "locate"],
 ["בקשו מהמכר לבדוק", "intro"],
 ["בדקו עם הקונה מקרה אחד", "pilot"],
 ["בררו תחילה מה קורה", "discovery"],
 ["בררו צורך אמיתי בשיחה", "discovery"],
];

export function resultsBucket(seconds) {
 const m = seconds / 60;
 return m < 2 ? "0-2" : m < 5 ? "2-5" : m < 10 ? "5-10" : "10+";
}

function randomId() {
 const b = new Uint8Array(6);
 crypto.getRandomValues(b);
 return Array.from(b, x => x.toString(16).padStart(2, "0")).join("");
}

function boot(source) {
 const send = window.fetch.bind(window);
 const id = randomId(); // memory only: a reload starts a new journey
 const flags = flagsFrom(location.search);
 let consent = false, seq = 0, buffer = [], total = 0, active = 0, last = performance.now(), visible = !document.hidden;
 let lastScreen = null, lastAction = null, lastRoute = null, discoveryKind = null, modelAnswered = false, flushTimer = 0;
 let optedOut = false, lastFamily = null, box = null, pill = null;
 const seen = new Set();

 function clock() {
  const n = performance.now();
  if (visible) active += Math.max(0, n - last);
  last = n;
  return Math.min(Math.floor(active / 5000) * 5, LIMITS.maxSeconds);
 }
 function emit(family, value) {
  if (!FAMILIES[family] || !FAMILIES[family].includes(value) || total >= LIMITS.eventsPerJourney) return;
  if (optedOut && !consent) return; // after a stop, nothing is kept, not even for later
  total++;
  lastFamily = family;
  buffer.push([family, value, clock()]);
  if (buffer.length >= LIMITS.eventsPerFlush) flush();
 }
 function once(family, value) {
  const k = family + ":" + value;
  if (seen.has(k)) return;
  seen.add(k);
  emit(family, value);
 }
 function flush() {
  clearTimeout(flushTimer);
  if (!consent || !buffer.length) return;
  while (buffer.length && seq <= LIMITS.maxSeq) {
   const e = buffer.splice(0, LIMITS.eventsPerFlush);
   const body = JSON.stringify({ j: id, s: source, f: flags, q: seq++, e });
   try {
    send("/api/event", { method: "POST", headers: { "content-type": "application/json" }, body, keepalive: true, credentials: "same-origin", cache: "no-store" }).catch(() => {});
   } catch {}
  }
 }
 function soon() {
  clearTimeout(flushTimer);
  flushTimer = setTimeout(() => { try { flush(); } catch {} }, 1500);
 }

 // Model route: the page asked the model and got an answer. Measured by watching the request, not its content.
 window.fetch = function (input, init) {
  const result = send(input, init);
  try {
   const url = typeof input === "string" ? input : input && input.url;
   const method = (init && init.method) || (input && input.method) || "GET";
   if (url && new URL(url, location.href).pathname === "/api/value" && String(method).toUpperCase() === "POST") {
    result.then(r => { if (r && r.ok) modelAnswered = true; }, () => {});
   }
  } catch {}
  return result;
 };

 function discovery(kind) {
  if (discoveryKind && discoveryKind !== kind) emit("method_switch", kind === "example" ? "to_example" : "to_personal");
  discoveryKind = kind;
  modelAnswered = false;
  emit("discovery", kind);
 }

 const panel = document.getElementById("panel");
 function currentScreen() {
  if (!panel || panel.hidden) return null;
  const g = panel.querySelector("[data-gap]")?.dataset.gap;
  if (g) return FAMILIES.screen.includes(g) ? g : "other";
  if (panel.querySelector(".value-discovery")) return "results";
  if (panel.querySelector("#input")) return "input";
  return "other";
 }
 function readAction() {
  const focus = panel.querySelector(".next-focus");
  if (!focus) return null;
  const label = focus.querySelector(".focus-label")?.textContent.trim();
  if (label === FOCUS_REVIEW) return null;
  if (label === FOCUS_PRACTICE) return "practice";
  const h = [...focus.querySelectorAll("h3")].find(x => x.textContent.trim() === NEXT_HEADING);
  for (let n = h && h.nextElementSibling; n; n = n.nextElementSibling) {
   if (n.tagName !== "P" || n.classList.contains("small")) continue;
   const text = n.textContent.trim();
   const hit = ACTION_PREFIXES.find(([prefix]) => text.startsWith(prefix));
   return hit ? hit[1] : null;
  }
  return null;
 }
 function onResults() {
  const route = modelAnswered ? "model" : "local";
  if (!lastRoute) { emit("route", route); once("results_t", resultsBucket(clock())); }
  else if (route !== lastRoute) emit("method_switch", route === "model" ? "to_model" : "to_local");
  lastRoute = route;
 }
 function checkScreen() {
  const s = currentScreen();
  if (s && s !== lastScreen) {
   if (lastScreen === "ready") lastAction = null;
   lastScreen = s;
   emit("screen", s);
   if (s === "results") onResults();
   soon();
  }
  if (s === "ready") {
   const a = readAction();
   if (a && a !== lastAction) { lastAction = a; emit("action", a); soon(); }
  }
 }

 function onClick(target) {
  const b = target && target.closest ? target.closest("button") : null;
  if (!b || b.disabled) return;
  if (b.id === "route-discover") return emit("start", "discover");
  if (b.id === "route-existing") return emit("start", "existing");
  // The stopper answers (demand-stopper.js) carry their id; emit() drops anything outside the closed list.
  if (b.dataset && b.dataset.stopper) return emit("stopper", b.dataset.stopper);
  // The fast road (fast-road.js, fast=1) marks its buttons "family:value"; emit() drops anything outside the closed list.
  // The pain answers (pain-entry.js, pain=1) carry their id; emit() drops anything outside the closed list.
  if (b.dataset && b.dataset.pain) return emit("pain", b.dataset.pain);
  // The answer under the name (pain-entry.js, pain=1) carries its code; emit() drops anything outside the closed list.
  if (b.dataset && b.dataset.fit) return emit("name_fit", b.dataset.fit);
  // The bridge question (pain-entry.js, pain=1): its button carries a code; emit() drops anything outside the closed list.
  if (b.dataset && b.dataset.bridge) return emit("bridge", b.dataset.bridge);
  if (b.dataset && b.dataset.fast) { const [family, value] = b.dataset.fast.split(":"); emit(family, value); return soon(); }
  const label = (b.textContent || "").trim();
  if (EXAMPLE_LABELS.includes(label)) return discovery("example");
  if (PERSONAL_LABELS.includes(label)) return discovery("personal");
  if (label === REMAP_USE) {
   const card = b.parentElement;
   return emit("remap", card && card.textContent.includes(REMAP_TEMPLATE_MARK) ? "template" : "source_candidate");
  }
  if (label === PRIOR_SAVE) {
   const purpose = document.getElementById("prior-purpose")?.value;
   const response = document.getElementById("prior-response")?.value;
   if (FAMILIES.prior_purpose.includes(purpose)) {
    emit("prior_purpose", purpose);
    if (FAMILIES.prior_response.includes(response)) emit("prior_response", response);
   }
   return soon();
  }
  const hit = LABELS.get(label);
  if (!hit) return;
  emit(hit[0], hit[1]);
  if (hit[0] === "copy" || hit[0] === "field") flush();
 }

 function mountConsent() {
  const host = document.querySelector("#intro .hero-copy");
  if (!host) return;
  const line = document.createElement("p");
  line.className = "small measure-consent";
  const label = document.createElement("label");
  box = document.createElement("input");
  box.type = "checkbox";
  box.id = "measure-consent";
  const text = document.createElement("span");
  text.textContent = " " + CONSENT_TEXT;
  label.append(box, text);
  line.append(label);
  const before = host.querySelector(".route-label");
  if (before) before.before(line); else host.append(line);
  box.addEventListener("change", () => {
   try { if (box.checked) startMeasuring(); else stopMeasuring(); } catch {}
  });
 }

 function startMeasuring() {
  consent = true;
  flush();
  showStop();
 }
 function stopMeasuring() {
  consent = false;
  optedOut = true;
  buffer = [];
  clearTimeout(flushTimer);
  if (box) box.checked = false;
  const old = pill;
  pill = null;
  if (old) {
   old.replaceChildren(Object.assign(document.createElement("span"), { textContent: STOPPED_TEXT }));
   setTimeout(() => { try { old.remove(); if (!pill) document.body.style.paddingBottom = ""; } catch {} }, 8000);
  }
 }
 // Fixed at the bottom of the screen; styled through the style object because the CSP has no inline styles.
 function showStop() {
  if (pill) return;
  pill = document.createElement("div");
  pill.className = "measure-optout";
  pill.setAttribute("aria-live", "polite");
  Object.assign(pill.style, { position: "fixed", left: "12px", bottom: "12px", zIndex: "50", display: "flex", alignItems: "center", gap: "10px", padding: "0 12px", maxWidth: "calc(100vw - 24px)", background: "var(--sheet)", color: "var(--ink)", border: "1px solid var(--input)", borderRadius: "3px", fontSize: "14px", boxShadow: "0 6px 18px -10px rgb(28 28 46/.45)" });
  const text = document.createElement("span");
  text.textContent = ACTIVE_TEXT;
  const stop = document.createElement("button");
  stop.type = "button";
  stop.className = "text-action";
  stop.textContent = STOP_LABEL;
  stop.addEventListener("click", () => { try { stopMeasuring(); } catch {} });
  pill.append(text, stop);
  document.body.append(pill);
  document.body.style.paddingBottom = "72px"; // the last buttons on the page can still scroll above the bar
 }

 document.addEventListener("click", ev => { try { onClick(ev.target); } catch {} }, true);
 document.addEventListener("change", ev => {
  try {
   const t = ev.target;
   if (!t || t.type !== "radio" || !t.checked) return;
   if (t.name === "ux-decision") emit("decision", t.value);
   else if (t.name === "early-access") emit("access", t.value);
  } catch {}
 }, true);
 document.addEventListener("input", ev => {
  try { if (ev.target && ev.target.id === "j-price" && ev.target.value.trim()) once("price_typed", "yes"); } catch {}
 }, true);
 document.addEventListener("visibilitychange", () => {
  try {
   clock();
   visible = !document.hidden;
   if (document.hidden) {
    if (lastFamily !== "exit") emit("exit", "hidden"); // the page was hidden or closed; why is not known
    flush();
   }
  } catch {}
 });
 addEventListener("pagehide", () => { try { flush(); } catch {} });
 if (panel) new MutationObserver(() => { try { checkScreen(); } catch {} }).observe(panel, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "data-gap"] });

 mountConsent();
 emit("arrive", "new");
}

try {
 const mode = typeof location === "object" ? new URLSearchParams(location.search).get("measure") : null;
 if (mode === "1" || mode === "test") boot(mode === "test" ? "synthetic" : "real");
} catch {}
