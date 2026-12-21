// When a short answer is worth offering to Claude, and what the code does with the reading.
// Claude only reads (api/read.js). The two functions here are plain code and decide the next step.
// Nothing leaves the browser from this file. The offer needs the visitor's own click.

const HEBREW = /[א-ת]/;
const LATIN = /[A-Za-z]{3}/;
const UNSURE = /^(?:אני\s+)?(?:(?:עוד\s+|עדיין\s+)?לא\s+(?:יודע|יודעת|בטוח|בטוחה|זוכר|זוכרת|חשבתי|הבנתי|ברור|בדקתי|קרה)|אין\s+לי|אולי|משהו|מה\s+הכוונה|כל\s+מי|לכל\s+מי|כולם|לכולם|לכל\s+אחד|להרוויח)(?=$|[\s,.?!])|\?\s*$|^(?:i\s+(?:don't|do\s+not)\s+(?:know|remember)|i'm\s+not\s+sure|not\s+sure|no\s+idea|something|anyone|everyone|too\s+early)\b/i;
const LIST = /[.!?;]\s+\S|\s(?:or|או)\s|\s\+\s|,\s*(?:וגם|ובנוסף|and\s+also)\s|\s(?:וגם|ובנוסף)\s|,[^,]+(?:,|\sו[א-ת]|\s(?:and|or)\s)/i;
const DID = /^(?:אני\s+)?[א-ת]{2,}תי(?=$|[\s,.])/;
const THING = /^(?:סדנה|קורס|מדריך|תבנית|טופס|דף|ערכה|ערכת|חוברת|רשימה|רשימת|טבלה|טבלת|מחשבון|סרטון|הרצאה|ליווי|ייעוץ)(?=$|\s)/;

/**
 * The local sign that the rules probably did not read this answer. Empty means keep the local path, with no offer.
 * @param {"deliverable"|"buyer"|"before"|"action"|"after"|"direction"} question
 * @param {string} text
 * @param {{parts?:boolean}} [local] parts: ownParts already split a direction sentence
 * @returns {""|"unsure"|"language"|"several"|"other"|"parts"}
 */
export function readingSignal(question, text, local = {}) {
  const t = String(text || "").trim().replace(/[.\s]+$/, "");
  if (!t) return "";
  if (UNSURE.test(String(text).trim())) return "unsure";
  if (!HEBREW.test(t) && LATIN.test(t)) return "language";
  if (question === "direction") return local.parts ? "" : "parts";
  if (question === "deliverable" || question === "buyer") {
    if (t.length > 90 || LIST.test(t)) return "several";
    if (question === "buyer" && THING.test(t)) return "other";
    return "";
  }
  if (question === "action") return DID.test(t) ? "" : "other";
  return DID.test(t) ? "other" : "";
}

/**
 * The step after a reading. Code decides; the reading supplies only the status and the visitor's own words.
 * null (no reading, or one that failed the check) keeps the local path.
 * @param {{status:string, pieces:{field:string, quote:string}[]}|null} reading
 * @param {string} question
 * @returns {{step:"local"}|{step:"use", values:Record<string,string>}|{step:"choose", options:string[]}|{step:"move", field:string, quote:string}|{step:"ask"}}
 */
export function routeReading(reading, question) {
  if (!reading) return { step: "local" };
  const { status, pieces } = reading;
  if (status === "none") return { step: "ask" };
  if (status === "several") return { step: "choose", options: pieces.map((p) => p.quote) };
  if (status === "other") return { step: "move", field: pieces[0].field, quote: pieces[0].quote };
  if (status === "one") return { step: "use", values: Object.fromEntries(pieces.map((p) => [question === "direction" ? p.field : question, p.quote])) };
  return { step: "local" };
}
