// Where the local rules could not read an answer, offers to send that one answer to Claude.
// Drawn on the screen that already shows what the rules made of the answer, so nothing jumps while typing.
// Nothing is sent without a click, one "no" holds until the page reloads, and the page works the same without it.
// Claude reads (POST /api/read). routeReading decides the step, and the visitor approves every change.
import { readingSignal, routeReading } from "./answer-reading.js";
import { inspectText } from "./privacy.js";

const TIMEOUT_MS = 22_000;
/** The same limit as READ_MAX_CHARS in api/_lib/reader.js: a longer answer would be refused there. */
export const OFFER_MAX_CHARS = 1200;
const SHOWN = {
  deliverable: "מה הלקוח יקבל?",
  buyer: "למי זה עשוי להתאים?",
  before: "מה היה המצב לפני?",
  action: "מה עשיתם בעצמכם בפועל?",
  after: "מה קרה אחר כך?",
  direction: "מה אפשר להציע, למי ובאיזו דרך?",
};
const PARTS = { buyer: "למי", before: "באיזו בעיה", deliverable: "מה יקבלו" };

let declined = false;
const settled = new Set();
const keyOf = (question, text) => question + "\n" + String(text || "").trim();

/**
 * @param {HTMLElement} host
 * @param {object} o
 * @param {"deliverable"|"buyer"|"before"|"action"|"after"|"direction"} o.question
 * @param {string} o.text
 * @param {{parts?:boolean}} [o.local] what the local rule already split
 * @param {(quote:string)=>void} [o.pick] one of several things was chosen, in the visitor's words
 * @param {(values:Record<string,string>)=>void} [o.use] the parts of one answer were approved
 * @param {string[]} [o.fields] the parts of a direction the screen can still take; the others are not shown, so an approval never promises a change that will not happen
 * @param {()=>void} o.again go back to the question
 * @param {typeof fetch} [o.send]
 * @returns {boolean} whether the offer was drawn
 */
export function readingOffer(host, { question, text, local, pick, use, fields, again, send = (...a) => fetch(...a) }) {
  const answer = String(text || "").trim();
  if (declined || answer.length > OFFER_MAX_CHARS || settled.has(keyOf(question, answer)) || !readingSignal(question, answer, local) || inspectText(answer).findings.length) return false;

  const box = host.appendChild(document.createElement("section"));
  box.className = "reading-offer";
  box.setAttribute("aria-label", "קריאה של התשובה");
  const add = (tag, content, className = "", parent = box) => {
    const e = parent.appendChild(document.createElement(tag));
    e.className = className;
    if (content) e.textContent = content;
    return e;
  };
  const quote = (content, parent = box) => Object.assign(add("p", content, "quote", parent), { dir: "auto" });
  const button = (label, run, className = "secondary", parent = box) => {
    const b = add("button", label, className, parent);
    b.type = "button";
    b.dir = "auto";
    b.onclick = run;
    return b;
  };
  // Every new message replaces the last one and takes the focus, so a screen reader and a keyboard land on it.
  const say = (message) => {
    box.replaceChildren();
    const p = add("p", message, "reading-message");
    p.tabIndex = -1;
    p.focus({ preventScroll: true });
  };
  const settle = (value = answer) => settled.add(keyOf(question, value));
  const close = () => { settle(); box.remove(); };
  const keep = () => button("להשאיר כמו שכתבתי", close, "text-action");

  add("p", "לא הצלחנו לקרוא את זה מקומית. לשלוח ל-Claude?", "reading-message");
  add("p", `תישלח רק התשובה שלכם לשאלה «${SHOWN[question]}», דרך Vercel. ייתכן שהיא תעובד מחוץ לישראל. אפשר להמשיך גם בלי לשלוח.`, "small");
  const details = add("details", "");
  add("summary", "מה יישלח", "", details);
  quote(answer, details);
  const row = add("div", "", "row");
  button("לשלוח את התשובה ל-Claude", read, "secondary", row);
  button("להמשיך בלי לשלוח", () => { declined = true; box.remove(); }, "text-action", row);
  return true;

  async function read() {
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), TIMEOUT_MS);
    let left = false;
    say("Claude קורא את התשובה. זה לוקח כמה שניות.");
    button("להמשיך בלי לחכות", () => { left = true; stop.abort(); close(); }, "text-action");
    let reading = null;
    try {
      const r = await send("/api/read", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ question, text: answer, consent: true }), signal: stop.signal });
      if (r.ok) reading = await r.json();
    } catch { /* keeps the local path */ } finally { clearTimeout(timer); }
    if (!left && box.isConnected) show(routeReading(reading, question));
  }

  function show(next) {
    if (next.step === "use" && fields) next.values = Object.fromEntries(Object.entries(next.values).filter(([field]) => fields.includes(field)));
    if (next.step === "choose" && pick) {
      say(question === "buyer" ? "Claude קרא כאן כמה קהלים, במילים שלכם. עם איזה להתחיל?" : "Claude קרא כאן כמה דברים נפרדים, במילים שלכם. עם איזה להתחיל?");
      for (const option of next.options) button(option, () => { settle(); settle(option); pick(option); });
      keep();
    } else if (next.step === "use" && use && Object.keys(next.values).length) {
      say("כך Claude קרא את זה, במילים שלכם:");
      for (const [field, value] of Object.entries(next.values)) {
        if (question === "direction") add("strong", PARTS[field] || "");
        quote(value);
      }
      button("להמשיך עם הקריאה הזו", () => { settle(); for (const v of Object.values(next.values)) settle(v); use(next.values); });
      keep();
    } else if (next.step === "use" || next.step === "choose") {
      settle();
      say("Claude קרא כאן תשובה לשאלה. אפשר להמשיך.");
    } else if (next.step === "move" || next.step === "ask") {
      say(next.step === "move"
        ? `Claude קרא כאן תשובה לשאלה «${SHOWN[next.field]}», ולא לשאלה «${SHOWN[question]}».`
        : `Claude לא מצא כאן תשובה לשאלה «${SHOWN[question]}».`);
      button("לענות על השאלה", () => { settle(); again(); });
      keep();
    } else {
      settle();
      say("הקריאה לא הצליחה. אפשר להמשיך עם מה שכתבתם.");
    }
  }
}
