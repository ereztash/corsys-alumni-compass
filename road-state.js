/*
 * What the short road knows, and what follows from what. No DOM and no network here, so every rule can be tested.
 *
 * Nothing is recomputed on the way back: each answer is kept under the choice it belongs to. Choosing another offer
 * shows a clean continuation, and choosing the first one again brings back its people, its message and its edits.
 * A new story opens a new branch, and the same story typed again returns to the old one without another model call.
 */
export const STEPS = ["story", "offer", "who", "message"];
export const MAX_WA = 3000;
const branchOf = (result) => ({ result, choice: "", edits: {}, picks: {}, links: {}, notes: {}, scope: {} });

export const newState = () => ({ step: "story", text: "", branches: {}, at: null, person: "", day: "", time: "", news: "" });
export const branch = (s) => (s.at === null ? null : s.branches[s.at]);

/** Opens the branch of a story. A result is stored once per story text. */
export function openBranch(s, text, result) {
  const key = text.trim();
  if (!Object.hasOwn(s.branches, key) || result) s.branches[key] = branchOf(result || null);
  if (s.at !== key) s.news = "";
  s.at = key;
  const b = branch(s);
  if (!b.result || !b.result.options.length) b.choice = "own";
  return b;
}
/** Filling it in alone gets a branch of its own, so it never reopens the answer it was meant to replace. */
export function openOwn(s, text) {
  const key = "\n" + text.trim();
  if (!Object.hasOwn(s.branches, key)) s.branches[key] = branchOf(null);
  if (s.at !== key) s.news = "";
  s.at = key;
  branch(s).choice = "own";
}
export const known = (s, text) => Object.hasOwn(s.branches, text.trim()) && !!s.branches[text.trim()].result;

const EMPTY = { name: "", gives: "", deed: "", quote: "", basis: "own", buyers: [] };
export function offer(s) {
  const b = branch(s);
  if (!b || !b.choice) return null;
  const base = b.result?.options.find((o) => o.id === b.choice) || EMPTY;
  return { ...base, ...(b.edits[b.choice] || {}) };
}
export const editOffer = (s, fields) => { const b = branch(s); b.edits[b.choice] = { ...(b.edits[b.choice] || {}), ...fields }; };
export const offerReady = (s) => { const o = offer(s); return !!(o && o.name.trim() && o.gives.trim()); };

const ANY_QUESTION = "מתי בפעם האחרונה זה היה אצלך על הפרק, ואיך זה נפתר?";
export const pick = (s) => { const b = branch(s); return b?.picks[b.choice] || { buyer: "", who: "" }; };
export const setPick = (s, fields) => { const b = branch(s); b.picks[b.choice] = { ...pick(s), ...fields }; };
export function audience(s) {
  const o = offer(s), p = pick(s);
  if (!o || !p.buyer) return null;
  if (p.buyer === "own") return p.who.trim() ? { who: p.who.trim().replace(/^ל(?=בעלי|בעלות|מנהל)/, "").replace(/[.,]+$/, ""), moment: "", question: ANY_QUESTION } : null;
  return o.buyers[Number(p.buyer.slice(1))] || null;
}
const linkKey = (s) => { const b = branch(s); return b.choice + "|" + pick(s).buyer; };
export const link = (s) => branch(s)?.links[linkKey(s)] || "";
export const setLink = (s, v) => { branch(s).links[linkKey(s)] = v; };
export const isJob = (s) => branch(s)?.result?.aim === "job";

/** The furthest step that has everything it needs. */
export function reach(s) {
  if (!branch(s)) return 0;
  if (!offerReady(s)) return 1;
  return audience(s) && link(s) ? 3 : 2;
}

const dot = (x) => x.trim().replace(/[.\s]+$/, "") + ".";
export const greeting = (person) => (person.trim() ? "היי " + person.trim() + "," : "היי,");

/** Said only when nothing shows the opposite: a sentence that was dropped on the way does not mean it never happened. */
const firstTime = (o) => !o.deed.trim() && !["did", "shared"].includes(o.basis);
/** The message as the page proposes it, before the person touches it. */
export function draft(s) {
  const o = offer(s), a = audience(s), how = link(s);
  if (!o || !a || !how) return "";
  const hi = greeting(s.person);
  if (how === "asked") return priced(s);
  const job = isJob(s), next = "אני רוצה לעשות את זה גם במשרה הבאה שלי", never = firstTime(o) ? " עוד לא עשיתי את זה בשביל אף אחד." : "";
  // To someone who could be the client: speak to them, never about "people like them".
  if (how === "know") {
    const plan = job ? next + ", ורציתי לשאול אותך קודם:" : o.deed ? "אני רוצה להציע את זה לעוד אנשים, ורציתי לשאול אותך קודם:" : "רציתי לשאול אותך לפני הכול:";
    return [hi, o.deed ? dot(o.deed) : "יש לי רעיון: " + dot(o.gives) + never, plan, a.question].join("\n");
  }
  // To someone who could introduce them: say exactly who they are looking for.
  const meet = "יש לך מישהו כזה להכיר לי?";
  if (how === "past" && o.deed) return [hi, "יש לי שאלה על מה ש" + (o.basis === "shared" ? "עשינו" : "עשיתי") + " אז: " + dot(o.name), "מה זה שינה אצלך מאז, אם בכלל?", (job ? next + ", ולכן חשוב לי לדבר עם " + a.who : "אני רוצה להציע את זה גם ל" + glue(a.who)) + ". " + meet].join("\n");
  const ask = job ? next + ", ולכן חשוב לי לדבר עם " + a.who + "." : (o.deed ? "אני רוצה להציע את זה גם ל" + glue(a.who) + ", ולפני כן" : "לפני הכול") + " חשוב לי לשאול מישהו כזה איך זה נראה אצלו.";
  return [hi, o.deed ? dot(o.deed) : "יש לי רעיון בשביל " + a.who + ": " + dot(o.gives) + never, ask + " עשר דקות בטלפון מספיקות.", meet].join("\n");
}
const glue = (who) => (/^[א-ת]/.test(who) ? who : "-" + who);

/** An offer with a price. A price goes out only with what it covers and by when. */
export const scope = (s) => { const b = branch(s); return { ready: offer(s)?.gives || "", until: "", price: "", ...(b.scope[b.choice] || {}) }; };
export const setScope = (s, fields) => { const b = branch(s); b.scope[b.choice] = { ...(b.scope[b.choice] || {}), ...fields }; };
export const missing = (s) => { const c = scope(s); return ["ready", "until", "price"].filter((k) => !c[k].trim()); };
const money = (c) => (/^[\d,.\s]+$/.test(c.price.trim()) ? c.price.trim() + " ש\"ח" : c.price.trim());
const by = (c) => c.until.trim().replace(/^עד\s+/, "");
function priced(s) {
  const c = scope(s), o = offer(s), before = o.basis === "shared" ? "עשיתי את זה קודם יחד עם אחרים." : firstTime(o) ? "זו הפעם הראשונה שאני עושה את זה בשביל לקוח." : "";
  return [greeting(s.person), "בהמשך למה שדיברנו, זו ההצעה שלי:", "מה יהיה מוכן: " + (c.ready.trim() || "…"), "עד מתי: " + (by(c) || "…"), "מחיר: " + (money(c) || "…"), before, "מתאים לך? אם משהו כאן לא מדויק, כדאי שנשנה אותו לפני שמתחילים."].filter(Boolean).join("\n");
}
/** What to write back after a yes: the same three details, and a time to begin. */
export function agreed(s) {
  const c = scope(s);
  return (missing(s).length ? "" : "סיכמנו: " + c.ready.trim().replace(/[.\s]+$/, "") + ", עד " + by(c) + ", במחיר " + money(c) + ". ") + "מתי נוח לך להתחיל?";
}

const noteKey = (s) => linkKey(s) + "|" + link(s);
const body = (t) => t.split("\n").slice(1).join("\n");
export const edited = (s) => Object.hasOwn(branch(s)?.notes || {}, noteKey(s));
export const message = (s) => (edited(s) ? branch(s).notes[noteKey(s)].text : draft(s));
export function editMessage(s, text) {
  const b = branch(s), k = noteKey(s);
  if (text === draft(s)) delete b.notes[k];
  else b.notes[k] = { text, base: body(draft(s)) };
}
export const resetMessage = (s) => { delete branch(s).notes[noteKey(s)]; };
/** True when a detail changed after the person edited the message, so the edit may no longer fit. */
export const stale = (s) => edited(s) && branch(s).notes[noteKey(s)].base !== body(draft(s));
export function setPerson(s, name) {
  const was = greeting(s.person);
  s.person = name.slice(0, 40);
  if (!edited(s)) return;
  const n = branch(s).notes[noteKey(s)];
  if (n.text.startsWith(was)) n.text = greeting(s.person) + n.text.slice(was.length);
}
export const waLink = (text) => { const u = "https://wa.me/?text=" + encodeURIComponent(text); return u.length <= MAX_WA ? u : ""; };

const ACCESS = { know: "direct", asked: "direct", through: "intro", past: "none" };
/** The fields a continuation link carries. The name of the person written to is never one of them. */
export function toLink(s) {
  const o = offer(s), a = audience(s), c = scope(s), how = link(s), name = s.person.trim();
  // The name is taken out of the message too, wherever it stands as a word of its own.
  const bare = message(s).replace(name ? greeting(name) : greeting(""), greeting(""));
  const msg = name ? bare.split(/([^\p{L}\p{M}]+)/u).map((w) => (w === name ? "…" : w)).join("") : bare;
  return { title: o.name, deliverable: o.gives, buyer: a.who, pain: a.moment || a.question, question: a.question, action: o.deed, supportEvidence: o.quote, outreach: msg, source: branch(s).result ? s.at : "", access: ACCESS[how], demand: how === "asked" ? "asked" : "unknown", price: c.price, serviceForm: c.until, confirmed: true };
}
const TOGETHER = /(?:^|\s)(?:ב?יחד|(?!(?:של|אצל|ל|אות|אית|עבור|בשביל)נו(?=[\s,.]|$))[א-ת]{2,}נו)(?=[\s,.]|$)/;
/** A state from a link, of this page or of the older one. */
export function fromLink(j) {
  const s = newState(), text = (j.source || j.deliverable).trim();
  const o = { id: "o1", name: j.title || j.deliverable, gives: j.deliverable, basis: !j.action ? "new" : TOGETHER.test(j.action) ? "shared" : "did", quote: j.supportEvidence || "", deed: j.question ? j.action || "" : "", buyers: [{ who: j.buyer || "", moment: j.question && j.pain === j.question ? "" : j.pain, question: j.question || ANY_QUESTION }] };
  if (j.source) s.text = text;
  openBranch(s, text, { route: "options", aim: "clients", noticed: "", options: [o] });
  branch(s).choice = "o1";
  setPick(s, o.buyers[0].who ? { buyer: "b0" } : { buyer: "own" });
  if (audience(s)) {
    setLink(s, j.demand === "asked" || j.demand === "paid" ? "asked" : j.access === "intro" ? "through" : j.access === "none" && o.deed ? "past" : "know");
    setScope(s, { ...(j.price ? { price: j.price } : {}), ...(j.question && j.serviceForm ? { until: j.serviceForm } : {}) });
    if (j.outreach && j.outreach !== draft(s)) editMessage(s, j.outreach);
  }
  return s;
}
