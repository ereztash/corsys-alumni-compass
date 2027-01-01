/*
 * What the short road knows, and what follows from what. No DOM and no network here, so every rule can be tested.
 *
 * Nothing is recomputed on the way back: each answer is kept under the choice it belongs to. Choosing another offer
 * shows a clean continuation, and choosing the first one again brings back its people, its message and its edits.
 * A new story opens a new branch, and the same story typed again returns to the old one without another model call.
 */
export const STEPS = ["story", "offer", "who", "message"];
export const MAX_WA = 3000;
const branchOf = (result) => ({ result, choice: "", edits: {}, picks: {}, links: {}, notes: {}, scope: {}, gapDraft: "" });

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
  // The person already said which one, so it is marked, and any other can be chosen instead.
  else if (!b.choice && b.result.stand) b.choice = b.result.options[0].id;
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

const EMPTY = { name: "", gives: "", deed: "", quote: "", skill: "", problem: "", told: false, basis: "own", buyers: [] };
const suggested = (s) => { const b = branch(s); return b?.result?.options.find((o) => o.id === b.choice) || null; };
export function offer(s) {
  const b = branch(s);
  if (!b || !b.choice) return null;
  return { ...EMPTY, ...suggested(s), ...(b.edits[b.choice] || {}) };
}
export const editOffer = (s, fields) => { const b = branch(s); b.edits[b.choice] = { ...(b.edits[b.choice] || {}), ...fields }; };
/** What these fields hold before a correction, and a way to put exactly them back when it is given up in the middle. */
export function hold(s, fields) {
  const b = branch(s), at = b.choice, kept = { ...(b.edits[at] || {}) };
  return () => { const e = (b.edits[at] ||= {}); for (const k of fields) if (Object.hasOwn(kept, k)) e[k] = kept[k]; else delete e[k]; };
}
/** A field that was emptied goes back to what was there. Only the sentence about the past may stay empty: maybe it did not happen. */
export function tidy(s) {
  const b = branch(s), e = b.edits[b.choice], base = suggested(s);
  if (!e || !base) return;
  for (const k of Object.keys(e)) if (e[k].trim() === (base[k] || "").trim() || (!e[k].trim() && k !== "deed")) delete e[k];
}

/*
 * Where each part of the offer came from. "yours" was written by the person, in the story or in a correction. "read" is
 * what was understood from the story. "offered" is a proposal, and "guess" is about people nobody has asked yet.
 */
export function origin(s, key) {
  const o = offer(s), e = branch(s)?.edits[branch(s).choice] || {};
  if (key === "who") return "guess";
  if (Object.hasOwn(e, key) && e[key].trim()) return "yours";
  if (key === "deed" || (key === "problem" && o.told) || (o[key] && (s.at || "").includes(o[key]))) return "yours";
  return key === "gives" ? "offered" : "read";
}
/** The offer and the people were built on these two. When one of them is corrected, what was built on it may no longer fit. */
const GROUND = { skill: "תיקון שלי. מה ידעתי לעשות: ", problem: "תיקון שלי. איזו בעיה זה פתר: " };
const fixes = (s) => { const e = branch(s)?.edits[branch(s).choice] || {}, base = suggested(s); return base ? Object.keys(GROUND).filter((k) => e[k]?.trim() && e[k].trim() !== base[k]) : []; };
export const outdated = (s) => fixes(s).length > 0;
/** The story with the corrections under it, one line for each. A second correction of the same thing replaces the first. */
export function corrected(s) {
  const fix = fixes(s), e = branch(s).edits[branch(s).choice];
  const kept = s.at.trim().split("\n").filter((l) => !fix.some((k) => l.startsWith(GROUND[k])));
  return [...kept, ...fix.map((k) => GROUND[k] + dot(e[k].replace(/\s+/g, " ")))].join("\n");
}
/**
 * What they wrote by hand under "something else", as one line under the story. Read again with it, the story comes back
 * with people and a question, which an offer written alone does not have. A second line replaces the first.
 */
const OWN = "תיקון שלי. מה אני מציע: ";
export function ownLine(s) {
  const b = branch(s), e = (b?.choice === "own" && b.edits.own) || {}, one = (x) => (x || "").replace(/\s+/g, " ").trim();
  if (!b || !one(e.gives)) return "";
  const said = [one(e.name), one(e.gives)].filter(Boolean).map(dot).join(" ") + (one(e.deed) ? " מה כבר עשיתי: " + dot(one(e.deed)) : "");
  return [...s.at.trim().split("\n").filter((l) => !l.startsWith(OWN)), OWN + said].join("\n");
}
/** Opens what came back for the corrected story, and remembers the way to the one before it. */
export function openCorrected(s, text, result) {
  const was = s.at, { unstood, gapDraft } = branch(s); openBranch(s, text, result); Object.assign(branch(s), { was, unstood, gapDraft }); s.text = text.trim();
}
export const before = (s) => { const w = branch(s)?.was; return w && Object.hasOwn(s.branches, w) ? w : ""; };
/**
 * What became different, and who brought it about, decides what the offer is. When the story does not say, it is asked
 * once and waits for nobody. After a return by link it is not known whether the story said it, so it is not asked.
 */
const CHANGED = "מה השתנה: ";
export const gap = (s) => { const b = branch(s), o = suggested(s); return !!o && o.basis !== "new" && b.result.change === "" && !s.at.includes("\n" + CHANGED); };
export const filled = (s, answer) => s.at.trim() + "\n" + CHANGED + dot(answer.replace(/\s+/g, " "));
/** What the story said about the change, for the lines that explain the offer. */
export const change = (s) => { const r = branch(s)?.result; return suggested(s) && r?.change ? { text: r.change, led: r.led } : null; };
export const employee = (s) => !!branch(s)?.result?.employee;
/** An idea stays an idea until the person says they have already done it once. */
export const isIdea = (s) => { const o = offer(s); return o?.basis === "new" && !o.deed.trim(); };
export const offerReady = (s) => { const o = offer(s); return !!(o && o.name.trim() && o.gives.trim()); };

const ANY_QUESTION = "מתי בפעם האחרונה זה היה אצלך על הפרק, ואיך זה נפתר?";
/**
 * The story already says who it is for and how they are connected: somebody is waiting for it, there is one person to
 * write to, or there is no way to reach them. So both are marked ahead of time, and only until the person marks something
 * else: whatever they chose is never replaced.
 */
const WAY = { asked: "asked", person: "know", no_way: "group" };
/** What the story settled about the chosen offer. It speaks of the first one, and a price is no use to whoever looks for a job. */
export const stand = (s) => { const b = branch(s), t = b?.result?.stand, first = b?.result?.options[0]; return t && first?.buyers.length && b.choice === first.id && !(t.kind === "asked" && isJob(s)) ? t : null; };
/**
 * Whoever has no way to those people, and already did this for one person, starts from that person: what changed there, and
 * who they know. Strangers in a group stay one press away. Not at a workplace, where it would ask for a way to those who
 * compete with it, and not where the story says it did not hold.
 */
const helped = (s) => { const r = branch(s).result; return !!offer(s)?.deed.trim() && !r.employee && r.led !== "undone"; };
/** The way that the story leads to, also while the person has taken the mark off. */
export const standWay = (s) => { const k = stand(s)?.kind; return k === "no_way" && helped(s) ? "past" : WAY[k] || ""; };
const ahead = (s) => (branch(s)?.unstood ? "" : standWay(s));
export const pick = (s) => { const b = branch(s); return b?.picks[b.choice] || { buyer: ahead(s) ? "b0" : "", who: "" }; };
export const setPick = (s, fields) => { const b = branch(s); b.picks[b.choice] = { ...pick(s), ...fields }; };
export function audience(s) {
  const o = offer(s), p = pick(s);
  if (!o || !p.buyer) return null;
  if (p.buyer === "own") return p.who.trim() ? { who: p.who.trim().replace(/^ל(?=בעלי|בעלות|מנהל)/, "").replace(/[.,]+$/, ""), moment: "", question: ANY_QUESTION, assumes: "", decides: "" } : null;
  return o.buyers[Number(p.buyer.slice(1))] || null;
}
const linkKey = (s) => { const b = branch(s); return b.choice + "|" + pick(s).buyer; };
export const link = (s) => { const b = branch(s); return b?.links[linkKey(s)] || (b && pick(s).buyer === "b0" ? ahead(s) : ""); };
export const setLink = (s, v) => { branch(s).links[linkKey(s)] = v; };
/** True while the way that the story settled is the way it goes, so nothing about people is left to ask before the message. */
export const settled = (s) => !!ahead(s) && pick(s).buyer === "b0" && link(s) === ahead(s);
/** One press takes it off, and then the page asks as it asks everyone. Another press brings it back. */
export function setSettled(s, yes) {
  const b = branch(s);
  b.unstood = !yes; delete b.links[b.choice + "|b0"];
  if (yes) delete b.picks[b.choice]; else setPick(s, { buyer: "" });
}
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
/**
 * The message while it is still being built, for the side of a wide screen: what is known so far, and a place that says
 * what will come from the step that was not taken yet.
 */
export function sketch(s) {
  const o = offer(s), a = audience(s);
  if (!o || !(o.deed.trim() || o.gives.trim())) return null;
  if (a && link(s)) return { text: message(s), next: "" };
  const lines = ["היי,", o.deed.trim() ? dot(o.deed) : "יש לי רעיון: " + dot(o.gives)];
  return a ? { text: [...lines, a.question].join("\n"), next: "" } : { text: lines.join("\n"), next: "כאן תבוא שאלה אחת, לפי מי שתבחרו בשלב הבא." };
}
/** The message as the page proposes it, before the person touches it. */
export function draft(s) {
  const o = offer(s), a = audience(s), how = link(s);
  if (!o || !a || !how) return "";
  const hi = greeting(how === "group" ? "" : s.person);
  if (how === "asked") return priced(s);
  const job = isJob(s), next = "אני רוצה לעשות את זה גם במשרה הבאה שלי", never = firstTime(o) ? " עוד לא עשיתי את זה בשביל אף אחד." : "";
  // To someone who could be the client: speak to them, never about "people like them".
  if (how === "know") {
    const plan = job ? next + "." : !o.deed ? "" : change(s)?.led === "undone" ? "קודם חשוב לי להבין איך זה עובד אצל אחרים." : "אני רוצה להציע את זה גם לאחרים.";
    return [hi, o.deed ? dot(o.deed) : "יש לי רעיון: " + dot(o.gives) + never, plan, a.question].filter(Boolean).join("\n");
  }
  // To many people at once: no name and nothing personal, one question that can be answered on the spot.
  if (how === "group") {
    const ask = "שאלה ל" + glue(a.who) + ": " + a.question, end = "תשובה קצרה כאן או בפרטי תעזור לי מאוד.";
    // The general question says "this", so what "this" is has to come first.
    if (a.question === ANY_QUESTION) return [hi, o.deed ? dot(o.deed) : "יש לי רעיון: " + dot(o.gives), ask, end].join("\n");
    const why = job ? next + ", וחשוב לי להבין איך זה נראה במקומות אחרים." : o.deed ? "אני רוצה להבין אם זה קורה גם אצל אחרים." : "יש לי רעיון שקשור לזה, ואני רוצה להבין קודם איך זה נראה אצל אחרים.";
    return [hi, ask, o.deed ? dot(o.deed) : "", why, end].filter(Boolean).join("\n");
  }
  // To someone who could introduce them: say exactly who they are looking for.
  const meet = "יש לך מישהו כזה להכיר לי?";
  if (how === "past" && o.deed) return [hi, "יש לי שאלה על מה ש" + (o.basis === "shared" ? "עשינו" : "עשיתי") + " אז: " + dot(o.name), "מה זה שינה אצלך מאז, אם בכלל?", (job ? next + ", ולכן חשוב לי לדבר עם " + a.who : "אני רוצה להציע את זה גם ל" + glue(a.who)) + ". " + meet].join("\n");
  const ask = job ? next + ", ולכן חשוב לי לדבר עם " + a.who + "." : o.deed ? "אני רוצה להציע את זה גם ל" + glue(a.who) + ", וקודם רק לשאול." : "לפני הכול חשוב לי לשאול מישהו כזה.";
  return [hi, o.deed ? dot(o.deed) : "יש לי רעיון בשביל " + a.who + ": " + dot(o.gives) + never, ask + " עשר דקות בטלפון מספיקות.", meet].join("\n");
}
/** What the button that sends says: to whom, when there is a name. */
export const sendTo = (person) => (person.trim() ? "לשלוח ל" + glue(person.trim()) + " בוואטסאפ" : "לשלוח בוואטסאפ");
const glue = (who) => (/^[א-ת]/.test(who) ? who : "-" + who);

/** An offer with a price. A price goes out only with what it covers and by when. "again" is someone they already worked for. */
export const scope = (s) => { const b = branch(s); return { ready: offer(s)?.gives || "", until: "", price: "", again: settled(s) && stand(s).again, ...(b.scope[b.choice] || {}) }; };
export const setScope = (s, fields) => { const b = branch(s); b.scope[b.choice] = { ...(b.scope[b.choice] || {}), ...fields }; };
export const missing = (s) => { const c = scope(s); return ["ready", "until", "price"].filter((k) => !c[k].trim()); };
const money = (c) => (/^[\d,.\s]+$/.test(c.price.trim()) ? c.price.trim() + " ש\"ח" : c.price.trim());
const by = (c) => c.until.trim().replace(/^עד\s+/, "");
/** What stands behind the offer: what was already done, or that it was not done yet. Whoever they already worked for knows it. */
function behind(s) {
  const o = offer(s), did = o.deed.trim();
  if (scope(s).again) return "";
  return [did && "מה כבר עשיתי: " + dot(did), o.basis === "shared" && !TOGETHER.test(did) && "עשיתי את זה קודם יחד עם אחרים.", firstTime(o) && "את זה עוד לא עשיתי קודם."].filter(Boolean).join("\n");
}
function priced(s) {
  const c = scope(s);
  return [greeting(s.person), "בהמשך למה שדיברנו, זו ההצעה שלי:", "מה יהיה מוכן: " + (c.ready.trim() || "…"), "עד מתי: " + (by(c) || "…"), "מחיר: " + (money(c) || "…"), behind(s), "אם משהו כאן לא מדויק, נשנה אותו לפני שמתחילים. מתאים לך?"].filter(Boolean).join("\n");
}
/** What to write back after a yes: the same three details, and a time to begin. */
export function agreed(s) {
  const c = scope(s);
  return (missing(s).length ? "" : "סיכמנו: " + c.ready.trim().replace(/[.\s]+$/, "") + ", " + (/^(?:ב?תוך|בעוד)\s/.test(by(c)) ? "" : "עד ") + by(c) + ", במחיר " + money(c) + ". ") + "מתי נוח לך להתחיל?";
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
/** Whoever introduces knows people by what they heard them say. The sentence is a guess, so it is worded as one, and it enters the message only when the writer adds it. */
export function sign(s) {
  const a = audience(s);
  return link(s) === "through" && a?.moment ? "אולי שמעת מישהו אומר: " + (/[?]$/.test(a.moment) ? a.moment : dot(a.moment)) : "";
}
export const canSign = (s) => !!sign(s) && !message(s).includes(audience(s).moment);
/** The line goes in right before the request that ends the message. */
export function addSign(s) {
  if (!canSign(s)) return false;
  const rows = message(s).split("\n");
  rows.splice(Math.max(rows.length - 1, 0), 0, sign(s));
  editMessage(s, rows.join("\n"));
  return true;
}
/** True when a detail changed after the person edited the message, so the edit may no longer fit. */
export const stale = (s) => edited(s) && branch(s).notes[noteKey(s)].base !== body(draft(s));
export function setPerson(s, name) {
  const was = greeting(s.person);
  s.person = name.slice(0, 40);
  if (!edited(s)) return;
  const n = branch(s).notes[noteKey(s)];
  if (n.text.startsWith(was)) n.text = greeting(s.person) + n.text.slice(was.length);
}
/*
 * Where people like these can be looked for. These are searches that the person runs, and never a group or a business that
 * the page claims to know. A place of business is on the map, and a map finds it also when no group of its owners exists.
 */
const RUNS = /^(?:בעלי|בעלות|מנהלי|מנהלות)\s+/;
const PLACE = /^(?:חנו(?:ת|יות)|מכו(?:ן|ני|נים)|משרד(?:י|ים)?|מסעד(?:ה|ות)|בתי?|גני|גן|אול(?:ם|מות|מי)|סטודיו|מרפא(?:ה|ות)|קליניק(?:ה|ות)|מספר(?:ה|ות)|מאפי(?:ה|ות)|נגרי(?:ה|ות)|מסגרי(?:ה|ות)|מוס(?:ך|כים|כי)|חוו(?:ה|ות|ת)|סוכנ(?:ות|ויות)|בוטיק(?:ים)?|מעד(?:נייה|ניות)|פיצרי(?:ה|ות)|מכול(?:ת|ות)|צימרים|מלונות|יקבים|מפעל(?:ים|י)?|מעבד(?:ה|ות)|פנסיונים?|חדרי|מועדוני)(?=\s|$)/;
/** Only the kind of people. Their size and what is said about them after it make a search find less. */
const kind = (who) => who.split(/[,(:]|\s(?:עם|בלי|ללא|עד|כמו|אשר|וגם|או|ש(?:יש|אין|לא|כבר|רק|עדיין|עובד|מנהל|מוכר|עוסק|רוצ|צריכ|מחפש|מתחיל|מזמינ|מטפל|מלמד|מארגנ|מקבל)[א-ת]*)(?=\s|$)/)[0]
  .split(/\s+/).filter((w) => w && !/^(?:קטנ|עצמאי|קטן|גדול|מקומי|פרטי)[א-ת]*$/.test(w)).slice(0, 4).join(" ");
export function searches(who) {
  const q = kind(who.trim()), place = [q.replace(RUNS, ""), q].find((x) => PLACE.test(x)), on = (text) => "https://www.google.com/search?q=" + encodeURIComponent(text);
  if (!q) return [];
  return [
    place && { kind: "map", text: place, url: "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(place) },
    { kind: "groups", text: q, url: on("site:facebook.com/groups " + q) },
    { kind: "circles", text: q, url: on(q + " קבוצה או ארגון") },
  ].filter(Boolean);
}
export const waLink = (text) => { const u = "https://wa.me/?text=" + encodeURIComponent(text); return u.length <= MAX_WA ? u : ""; };

/** A group is the one way to write that is none of the three, and a link of this page without any of them means it. */
const ACCESS = { know: "direct", asked: "direct", through: "intro", past: "none" };
/** Takes a name out of a text: all of it, any one part of it, and either after a one-letter prefix as in "לדנה". */
function withoutName(text, name) {
  const parts = name.split(/[^\p{L}\p{M}]+/u).filter(Boolean);
  const hide = (w) => (parts.includes(w) ? "…" : /^[ולבמשכ]/.test(w) && w.length > 3 && parts.includes(w.slice(1)) ? w[0] + "…" : w);
  return parts.length ? text.split(/([^\p{L}\p{M}]+)/u).map(hide).join("").replace(/…(?:[ '"׳־-]…)+/g, "…") : text;
}
/** The fields a continuation link carries. The field with the name of the person written to is never one of them. */
export function toLink(s) {
  const o = offer(s), a = audience(s), c = scope(s), how = link(s), name = s.person.trim();
  const bare = message(s).replace(greeting(name), greeting(""));
  // Only an edited message can hold the name again. The drafted one is made of the fields below.
  const msg = name && edited(s) ? withoutName(bare, name) : bare;
  return { title: o.name, deliverable: o.gives, buyer: a.who, pain: a.moment || a.question, question: a.question, action: o.deed, supportEvidence: o.quote, outreach: msg, source: branch(s).result ? s.at : "", access: ACCESS[how], demand: how !== "asked" ? "unknown" : c.again ? "paid" : "asked", benefit: o.skill, before: o.problem, transferBoundary: a.assumes, decides: a.decides, aim: isJob(s) ? "job" : "clients", price: c.price, ready: c.ready === o.gives ? "" : c.ready, serviceForm: c.until, confirmed: true };
}
const TOGETHER = /(?:^|\s)(?:ב?יחד|(?!(?:של|אצל|ל|אות|אית|עבור|בשביל)נו(?=[\s,.]|$))[א-ת]{2,}נו)(?=[\s,.]|$)/;
/** A state from a link, of this page or of the older one. */
export function fromLink(j) {
  const s = newState(), text = (j.source || j.deliverable).trim();
  const o = { id: "o1", name: j.title || j.deliverable, gives: j.deliverable, basis: !j.action ? "new" : TOGETHER.test(j.action) ? "shared" : "did", quote: j.supportEvidence || "", deed: j.question ? j.action || "" : "", skill: (j.question && j.benefit) || "", problem: (j.question && j.before) || "", buyers: [{ who: j.buyer || "", moment: j.question && j.pain === j.question ? "" : j.pain, question: j.question || ANY_QUESTION, assumes: (j.question && j.transferBoundary) || "", decides: j.decides || "" }] };
  if (j.source) s.text = text;
  openBranch(s, text, { route: "options", aim: j.aim || "clients", options: [o] });
  branch(s).choice = "o1";
  setPick(s, o.buyers[0].who ? { buyer: "b0" } : { buyer: "own" });
  if (audience(s)) {
    setLink(s, j.demand === "asked" || j.demand === "paid" ? "asked" : j.access === "intro" ? "through" : j.access === "none" && o.deed ? "past" : j.question && !j.access ? "group" : "know");
    setScope(s, { ...(j.ready ? { ready: j.ready } : {}), ...(j.price ? { price: j.price } : {}), ...(j.question && j.serviceForm ? { until: j.serviceForm } : {}), ...(j.question && j.demand === "paid" ? { again: true } : {}) });
    if (j.outreach && j.outreach !== draft(s)) editMessage(s, j.outreach);
  }
  return s;
}
