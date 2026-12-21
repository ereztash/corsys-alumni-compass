// Two screens that give something back before asking for anything more, and two short summaries of what was chosen there.
// This file only draws. Reading the person's text is in own-words.js, the arithmetic is in economic-scenario.js.
// Nothing here is sent, saved, or written into a draft or into the price field.
import {likePlaces} from "./payer-search.js";
import {personalWords} from "./own-words.js";
import {ONE_MONTH,UNKNOWN,WAYS,wayById,CRITERIA,REACH,KINDS,ERRORS,FIXED,TITLE,parseAmount,parseHours,parseCount,headline,requirements,results,leftOut,verdict,pointTo,planLines,count,spoken,money,inputFor,scenario,toFit} from "./economic-scenario.js";

const make=(host,tag,text="",css="")=>{const e=host.appendChild(document.createElement(tag));if(css)e.className=css;if(text)e.textContent=text;return e;};
const said=(host,text,css="")=>Object.assign(make(host,"p",text,css),{dir:"auto"});
const press=(host,label,run,css="secondary")=>Object.assign(make(host,"button",label,css),{type:"button",dir:"auto",onclick:run});
let serial=0;
// One labelled field. The message under it is tied to the field, so a screen reader hears it on focus.
function field(host,{label,hint="",value="",rows=0,numeric=false,onInput}){
 const box=make(host,"div","","early-field"),id="early-"+(++serial),name=make(box,"label",label);name.htmlFor=id;
 const input=make(box,rows?"textarea":"input");input.id=id;input.value=value;
 if(rows)input.rows=rows;else{input.type="text";input.autocomplete="off";}
 if(numeric){input.inputMode="decimal";input.dir="ltr";}else input.dir="auto";
 const note=make(box,"p",hint,"early-hint");note.id=id+"-note";input.setAttribute("aria-describedby",note.id);
 const say=(text,wrong=false)=>{note.textContent=text;note.dataset.wrong=String(wrong);input.setAttribute("aria-invalid",String(wrong));};
 input.oninput=()=>onInput?.(input.value,say);
 return {box,input,note,say};
}

/**
 * What the person already wrote, in their own words, with a first wording they can change.
 * @param {HTMLElement} p
 * @param {object} o
 * @param {{did:string,change:string|null,but:string|null,draft:string,group:boolean,others:object[]}} o.found from readOwnCase
 * @param {boolean} [o.econ] the next screen is the calculation
 * @param {(x:{did:string,change:string,offer:string,pain:string})=>void} o.onUse
 * @param {(other:object)=>void} o.onOther another sentence from the same text
 * @param {()=>void} o.onRegular the question that was asked here before
 */
export function renderOwnWords(p,{found,asks="",notice="",econ=false,regular="question",onUse,onOther,onRegular}){
 const asked=!!found.asked,tool=regular==="tool";
 make(p,"p","מתוך מה שכתבתם","ux-origin-note");
 make(p,"h2","מזה אפשר להתחיל");
 if(notice)make(p,"p",notice,"small");
 const source=make(p,"section","","quiet-source early-source");source.setAttribute("aria-label","מה שסיפרתם");
 // The reader can take a sentence for a result when it is not one. One press takes it out of this screen and of the first message, one more puts it back.
 let change=found.change||"";
 make(source,"p",asked?"מה מבקשים מכם":found.requested?"מה ביקשו מכם, ושילמו עליו":"מה עשיתם","early-label");said(source,"«"+found.did+"»","ux-source-text");
 if(!asked){
  make(source,"p","מה קרה אחר כך, לפי הסיפור שלכם","early-label");
  if(change){
   const after=make(source,"div");after.setAttribute("aria-live","polite");
   const draw=moved=>{after.replaceChildren();
    if(change)said(after,"«"+change+"»","ux-source-text");else make(after,"p","הורדנו את המשפט הזה, והוא לא ייכנס לפנייה.","early-hint");
    const turn=press(after,change?"זה לא מה שקרה אחר כך":"להחזיר את המשפט",()=>{change=change?"":found.change;draw(true);},"text-action");if(moved)turn.focus();};
   draw(false);
  }else make(source,"p","לא כתבתם מה השתנה. אפשר להמשיך, ולברר את זה בהמשך.","early-hint");
 }
 if(found.but){make(source,"p","וגם כתבתם","early-label");said(source,"«"+found.but+"»","ux-source-text");}
 if(asks){make(source,"p","מי עוד פנה אליכם","early-label");said(source,"«"+asks+"»","ux-source-text");}
 make(source,"p","כך סיפרתם. לא בדקנו את זה.","early-hint");

 // Without a wording of ours the field starts empty, and the line under it says what to write.
 const standing=found.draft?"הצעה ראשונה לניסוח, מהמילים שלכם. אפשר לשנות הכול.":"הניסוח שלכם. אפשר לשנות אותו גם בהמשך.";
 const empty="מהמשפט הזה לא יצא לנו ניסוח מוכן. כתבו במשפט אחד מה הייתם עושים עבור אדם אחר.";
 // Words that belong only to the private case: a hint, never a block.
 const hintFor=text=>{if(!text.trim())return found.draft?"כתבו במשפט אחד מה הייתם עושים עבור אדם אחר.":empty;const own=personalWords(text);return own.length?"יש כאן מילים מהמקרה הפרטי שלכם: "+own.map(w=>"«"+w+"»").join(", ")+". לאדם אחר כדאי לכתוב בלעדיהן.":standing;};
 const offer=field(p,{label:"איך הייתם מציעים את זה לאדם אחר?",hint:hintFor(found.draft),value:found.draft,rows:3,onInput:(v,say)=>say(hintFor(v))});
 offer.input.placeholder="מה הייתם עושים עבורו, במשפט אחד";
 if(found.group)make(offer.box,"p","כתבתם «אנחנו». השאירו כאן רק את החלק שאתם יודעים לעשות.","early-hint");
 const why=asked?"":found.because||"";
 const pain=field(p,{label:asked?"מה קשה להם, לפי מה שהם אומרים? (אפשר גם אחר כך)":"מה היה קשה לפני כן? (אפשר גם אחר כך)",hint:why?"לקחנו את זה מהמשפט שלכם. אפשר לתקן. מזה תיבנה השאלה הראשונה לאדם אחר.":"מזה תיבנה השאלה הראשונה לאדם אחר, ולכן תצטרכו את זה לפני הפנייה.",value:why,rows:2});

 const row=make(p,"div","","row");
 press(row,econ?"לראות מה צריך כדי להרוויח מזה":"לבדוק את הכיוון הזה",()=>{
  const text=offer.input.value.trim();
  if(!text){offer.say("כתבו במשפט אחד מה הייתם עושים עבור אדם אחר.",true);offer.input.focus();return;}
  onUse({did:found.did,change,offer:text,pain:pain.input.value.trim()});
 },"primary");
 if(found.others.length){
  const more=make(p,"details","","clarity-secondary early-others");make(more,"summary","זה לא המשפט הנכון");
  make(more,"p",tool?"אלה משפטים נוספים מהטקסט שלכם. אפשר לבחור אחד מהם.":"אלה משפטים נוספים מהטקסט שלכם. בחרו אחד, או ענו על שאלה במקומו.","early-hint");
  const list=make(more,"div","","field-options");
  for(const other of found.others)press(list,"«"+other.did+"»",()=>onOther({...other,others:[...found.others.filter(x=>x!==other),{did:found.did,change:change||null,but:found.but,draft:found.draft,group:found.group}]}));
  if(!tool)press(more,"אף אחד מהם, לענות על שאלה",onRegular);
 }else if(!tool)press(p,asked?"לענות על שאלה אחרת":"זה לא המשפט הנכון, לענות על שאלה",onRegular);
 if(tool)press(p,"לראות את הכיוון שהכלי מציע",onRegular,"text-action");
}

/**
 * For a text with no single thing this person did: one question, about what people already come to them for.
 * @param {HTMLElement} p
 * @param {object} o `notice`; `paid`, a payment read in the text; `asks`, others who already asked, as written; `onAnswer(text)`; `onRegular()` goes to the older question
 */
export function renderAsk(p,{notice="",paid=null,asks="",onAnswer,onRegular}){
 // A payment or a request that is already in the text is said back first. "Nothing was found" would be wrong for this person.
 const told=[paid?.quote,asks].filter(Boolean).map(x=>"«"+x+"»").join(" וגם ");
 make(p,"p","שאלה אחת","ux-origin-note");
 make(p,"h2",paid?"על מה שילמו לכם?":asks?"מה בדיוק ביקשו מכם?":"מה מבקשים מכם שוב ושוב?");
 if(notice)make(p,"p",notice,"small");
 said(p,told?"כתבתם: "+told+". זו התחלה טובה. "+(paid?"מה עשיתם בשביל מי ששילם?":"מה ביקשו שתעשו?")
  :"לא זיהינו בטקסט דבר אחד מסוים שכבר עשיתם. מה שאנשים פונים אליכם בשבילו הוא התחלה טובה, גם אם עוד לא שילמו לכם על זה.","early-lead");
 const answer=field(p,{label:"במשפט אחד, במילים שלכם",hint:paid?"משהו שעשיתם בעצמכם, למשל «תיקנתי», «הכנתי» או «לימדתי».":"גם משהו קטן מתאים: עזרה, הסבר, תיקון.",rows:2});
 press(make(p,"div","","row"),"להמשיך",()=>{
  const text=answer.input.value.trim();
  if(!text){answer.say("כתבו משפט אחד, או עברו לשאלה האחרת.",true);answer.input.focus();return;}
  onAnswer(text);
 },"primary");
 press(p,"לא מבקשים ממני משהו קבוע, לענות על שאלה אחרת",onRegular,"text-action");
}

const kindOf=(host,kind)=>{const k=make(host,"span",KINDS[kind],"early-kind");k.dataset.kind=kind;return k;};
// label, number, and where the number came from. The origin is written, not only coloured.
function rows(host,list){for(const x of list){const line=make(host,"span","","early-row");line.dataset.key=x.key;make(line,"span",x.label+": ","early-name");const v=make(line,"bdi",x.text,"early-value");v.dir="rtl";make(line,"span"," ");kindOf(line,x.kind);}}

/**
 * The same experience in three ways, and what each one asks for. Counted backwards from a sum the person chose.
 * @param {HTMLElement} p
 * @param {object} o
 * @param {object} o.plan from freshPlan or readPlan; changed in place as the person types
 * @param {string} o.offer the direction without a way
 * @param {boolean} [o.hours] false is variant B: sum, customers and price only
 * @param {string} [o.note] one line above the fields, when the direction changed after the numbers were typed
 * @param {()=>void} [o.onChange]
 * @param {()=>void} o.onDone
 */
export function renderWays(p,{plan,offer,hours=true,note="",onChange=()=>{},onDone}){
 make(p,"p","חשבון, לא תחזית","ux-origin-note");
 make(p,"h2","מה צריך כדי להרוויח מזה?");
 const quote=make(p,"section","","quiet-source early-source");quote.setAttribute("aria-label","הכיוון");said(quote,offer,"ux-source-text");
 const lead=make(p,"p",hours?"אותו ניסיון אפשר להציע בשלוש דרכים. כתבו סכום ושעות, וראו מה כל דרך דורשת.":"אותו ניסיון אפשר להציע בשלוש דרכים. כתבו סכום, וראו כמה לקוחות ואיזה מחיר כל דרך דורשת.","early-lead");
 if(note)make(p,"p",note,"ux-input-feedback early-note");

 // A field that cannot be read leaves the number empty: a calculation must never run on something else than what is on screen.
 // A hint may depend on what is already written, so it is read again on every change.
 const live=[];
 const number=(host,o)=>{const hint=()=>(typeof o.hint==="function"?o.hint():o.hint)||"",f=field(host,{label:o.label,hint:hint(),numeric:true,value:o.value===null?"":String(o.value),onInput:(raw,say)=>{const {value,error}=o.parse(raw);o.set(value);say(error?ERRORS[error]:hint(),!!error);update();}});if(typeof o.hint==="function")live.push(()=>{if(f.note.dataset.wrong!=="true")f.note.textContent=hint();});return f;};
 const ask=make(p,"div","","early-fields");
 number(ask,{label:"סכום רצוי לחודש, ₪",value:plan.goal,hint:plan.goalQuote?"מהטקסט שלכם: «"+plan.goalQuote+"»":"",parse:raw=>parseAmount(raw),set:v=>{plan.goal=v;}});
 if(hours)number(ask,{label:"שעות פנויות בשבוע",value:plan.available,hint:plan.hoursQuote?"מהטקסט שלכם: «"+plan.hoursQuote+"»":"",parse:raw=>parseHours(raw),set:v=>{plan.available=v;}});
 const top=make(p,"p","","early-headline");top.setAttribute("aria-live","polite");

 const choice=make(p,"fieldset","","early-ways");make(choice,"legend","איך תרצו להציע את זה?");
 const cards=WAYS.map(w=>{
  const card=make(choice,"label","","early-way"),radio=make(card,"input"),body=make(card,"span","","early-body"),id="early-"+(++serial);
  radio.type="radio";radio.name="early-way";radio.value=w.id;radio.checked=plan.way===w.id;
  make(body,"strong",w.label).id=id;const more=make(body,"span","","early-about");more.id=id+"-about";
  const line=make(more,"span",w.line,"early-line"),numbers=make(more,"span","","early-numbers"),decides=make(more,"span","מה מכריע: "+w.deciding+".","early-line");
  const pointed=make(body,"span","לפי מה שחשוב לכם","early-pointed");pointed.hidden=true;
  radio.setAttribute("aria-labelledby",id);radio.setAttribute("aria-describedby",more.id);
  // The other two become shorter when one is chosen, so the page is moved by the same amount and the chosen one stays under the finger.
  radio.onchange=()=>{const at=card.getBoundingClientRect().top;plan.way=w.id;detail();update();scrollBy(0,card.getBoundingClientRect().top-at);};
  return {w,card,radio,line,numbers,decides,pointed};
 });

 // One number decides first. The rest of the numbers wait behind a closed line.
 const first=make(p,"div","","early-exact");
 const answer=make(p,"section","","early-answer");answer.setAttribute("aria-live","polite");answer.setAttribute("aria-label","מה יוצא מהחשבון");
 // Asked only after the work itself was counted: the answer above says how much time is left for it.
 const search=make(p,"div","","early-exact");
 const exact=make(p,"div","","early-exact");
 function detail(){
  live.length=0;for(const box of [first,search,exact])box.replaceChildren();first.hidden=!plan.way||!hours;search.hidden=true;exact.hidden=!plan.way;if(!plan.way)return;
  const w=wayById(plan.way),row=plan.rows[w.id];
  if(hours)number(first,{label:"כמה שעות עבודה לוקח לקוח אחד?",value:row.hours,hint:w.id==="ready"?"המסירה והשאלות שאחריה. ההכנה החד פעמית לא נכנסת לחשבון.":"כולל הכנה ותיקונים. הערכה מהפעם הקודמת מספיקה.",parse:raw=>parseHours(raw,"hours"),set:v=>{row.hours=v;}});
  if(hours)number(search,{label:"כמה שעות בחודש ילכו על חיפוש לקוחות?",value:plan.sales,hint:"הודעות, שיחות ופגישות עם מי שעוד לא קנה. הערכה מספיקה.",parse:raw=>parseHours(raw,"sales"),set:v=>{plan.sales=v;}});
  const box=make(exact,"details","","clarity-secondary");
  make(box,"summary",hours?"לשנות עוד מספרים: לקוחות, מחיר, הוצאות":"לשנות את הלקוחות או את המחיר");
  const grid=make(box,"div","","early-fields");
  number(grid,{label:"לקוחות בחודש",value:row.customers,hint:()=>row.price!==null&&plan.goal!==null?"אם משאירים ריק: יחושב מהסכום ומהמחיר שכתבתם.":"אם משאירים ריק: "+count(w.customers)+", כדוגמה.",parse:parseCount,set:v=>{row.customers=v;}});
  number(grid,{label:"מחיר לכל לקוח, ₪",value:row.price,hint:"אם משאירים ריק: יחושב מהסכום שכתבתם.",parse:raw=>parseAmount(raw,"price"),set:v=>{row.price=v;}});
  number(grid,{label:"כמה כבר שילמו לכם על עבודה כזאת, ₪",value:plan.paid,hint:plan.paidQuote?"מהטקסט שלכם: «"+plan.paidQuote+"»":"רק אם זה קרה.",parse:raw=>parseAmount(raw,"price"),set:v=>{plan.paid=v;}});
  if(!hours)return;
  number(grid,{label:"הוצאה לכל לקוח, ₪",value:plan.costs,hint:"כלים, נסיעה, חומרים.",parse:raw=>parseAmount(raw,"costs"),set:v=>{plan.costs=v;}});
  number(grid,{label:"ניהול, שעות",value:plan.admin,hint:"בחודש: תיאומים, חשבוניות.",parse:raw=>parseHours(raw,"admin"),set:v=>{plan.admin=v;}});
  number(grid,{label:"שיווק וכלים, ₪",value:plan.acquisition,hint:"בחודש.",parse:raw=>parseAmount(raw,"acquisition"),set:v=>{plan.acquisition=v;}});
 }

 // What matters to the person, with a reason and with what would turn it around. Never a score.
 const help=make(p,"details","","clarity-secondary early-help");make(help,"summary","מתלבטים? בחרו מה הכי חשוב לכם עכשיו");
 const picks=make(help,"div","","field-options"),reachBox=make(help,"div","","early-reach"),because=make(help,"p","","early-because");because.setAttribute("aria-live","polite");
 const criterionButtons=CRITERIA.filter(c=>hours||!["hours","perhour"].includes(c.id)).map(c=>{const b=press(picks,c.label,()=>{plan.criterion=plan.criterion===c.id?"":c.id;update();});return {c,b};});
 make(reachBox,"p","לכמה אנשים כאלה אתם כבר יכולים להגיע?","early-label");const reachRow=make(reachBox,"div","","field-options");
 const reachButtons=REACH.map(c=>{const b=press(reachRow,c.label,()=>{plan.reach=c.id;update();});return {c,b};});

 const limits=make(p,"details","","clarity-secondary early-limits");make(limits,"summary","מה עוד החשבון הזה לא יודע");const list=make(limits,"ul");for(const line of [...FIXED,ONE_MONTH])make(list,"li",line);
 const bound=make(p,"p",UNKNOWN,"early-hint early-bound"),named=make(p,"p","","early-hint early-named"),foot=make(p,"div","","row"),go=press(foot,"להמשיך",()=>onDone(),"primary");
 // What a person may skip comes after the way forward.
 p.append(help,limits);

 function update(){
  top.textContent=hours?headline(plan):"";top.hidden=!top.textContent;for(const refresh of live)refresh();
  const point=plan.criterion?pointTo(plan.criterion,{reach:plan.reach,plan}):{first:"",reason:"",turns:"",ask:""};
  for(const {c,b} of criterionButtons)b.setAttribute("aria-pressed",String(plan.criterion===c.id));
  for(const {c,b} of reachButtons)b.setAttribute("aria-pressed",String(plan.reach===c.id));
  reachBox.hidden=plan.criterion!=="hours";
  const pointed=wayById(point.first);
  because.textContent=pointed?"זה מצביע על «"+pointed.label+"»: "+point.reason+" זה ישתנה אם: "+point.turns+"."+(plan.criterion==="perhour"?"":" זו הערכה שלנו, בלי נתונים מאחוריה."):plan.criterion==="hours"?"":point.ask;
  let shown=false;
  for(const card of cards){
   const picked=plan.way===card.w.id;card.radio.checked=picked;card.pointed.hidden=point.first!==card.w.id;card.numbers.replaceChildren();
   // Less to read: all three are laid out until one is chosen. After that only the chosen one is, and the others open again with one press.
   card.line.hidden=!!plan.way&&!picked;card.decides.hidden=!picked;
   const list=requirements(plan,card.w.id,hours);if(list.length)shown=true;if(!plan.way||picked)rows(card.numbers,list);
  }
  lead.hidden=!!plan.way;answer.replaceChildren();answer.hidden=!plan.way||!shown;
  if(!answer.hidden){
   const v=verdict(plan,plan.way,hours),list=hours&&plan.rows[plan.way].hours!==null?results(plan,plan.way):[];
   answer.dataset.status=v.status;make(answer,"h3","לפי המספרים שלכם");
   // A price that somebody really paid stands above the rows, which rest on an assumed number of customers.
   const says=spoken(v),real=v.paid&&says[0]===v.paid?says.shift():"";if(real)make(answer,"p",real,"early-say");
   // The sum they wrote is not repeated as a result. It is shown once a price was typed or an expense comes off it.
   if(list.length)rows(make(answer,"div","","early-numbers"),list.filter(x=>x.key==="revenue"?plan.rows[plan.way].price!==null||list.some(y=>y.key==="contribution"):x.key!=="total_hours"||v.status!=="fits"));
   says.forEach((t,i)=>make(answer,"p",t,i||real?"":"early-say"));
   const left=hours?leftOut(plan):[];if(left.length)make(answer,"p","לא נכלל כי לא כתבתם: "+left.join(", ")+".","early-hint");
  }
  search.hidden=!hours||!plan.way||plan.rows[plan.way].hours===null;limits.hidden=bound.hidden=!shown;
  named.textContent=plan.way?"להצעה שלכם יתווסף: «"+wayById(plan.way).suffix.replace(/^, /,"")+"».":"";named.hidden=!plan.way;go.className=plan.way?"primary":"secondary";go.textContent=plan.way?"להמשיך עם «"+wayById(plan.way).label+"»":"להמשיך בלי לבחור דרך";
  onChange();
 }
 detail();update();
}

/**
 * The calculation in short on the decision screen. Everything in it carries its origin.
 * @param {HTMLElement} host
 * @param {{plan:object|null,hours?:boolean,onOpen:()=>void}} o
 */
export function renderPlan(host,{plan,hours=true,onOpen}){
 const w=plan&&wayById(plan.way),box=make(host,"section","","early-plan");
 make(box,"h3",w?"הדרך שבחרתם: "+w.label:"מה צריך כדי להרוויח מזה?");
 if(!w){make(box,"p","עוד לא בחרתם איך להציע את זה. אפשר להמשיך גם בלי זה.","early-hint");press(box,"לפתוח את החשבון",onOpen);return box;}
 const short=requirements(plan,w.id,hours),v=verdict(plan,w.id,hours);
 // What it asks of a buyer, whether the hours are enough, and what was already paid. Every number and its origin wait in the closed list.
 if(short.length){if(!v.buyer)rows(make(box,"div","","early-numbers"),short);spoken({...v,turn:""}).forEach((t,i)=>make(box,"p",t,i?"":"early-say"));}
 else make(box,"p","בדיקה ראשונה: "+w.test+".");
 const all=make(box,"details","","clarity-secondary");make(all,"summary","כל החשבון");make(all,"p",TITLE+".","early-hint");const list=make(all,"ul");for(const line of planLines(plan,hours))make(list,"li",line);
 press(box,"לשנות את החשבון",onOpen);
 return box;
}

// The one thing still missing for a first question, asked in place and without opening the whole form.
export function renderHardBefore(host,onChange,{asked=false}={}){
 return field(host,{label:asked?"מה קשה להם, במילים שלהם?":"מה היה קשה לפני כן?",hint:"משפט אחד. ממנו תיבנה השאלה הראשונה לאדם מהקהל.",rows:2,onInput:v=>onChange(v)}).box;
}
/**
 * A direction is put aside for a reason only the person knows. Optional, kept in this tab, and written into the copy they download.
 * @param {HTMLElement} host
 * @param {{value?:string,onInput:(words:string)=>void}} options
 */
export function renderStopNote(host,{value="",onInput}){
 return field(host,{label:"מה היה צריך להשתנות כדי שתחזרו לזה? (לא חובה)",hint:"זה נשאר בדף הזה ונכנס לעותק שתורידו.",value,rows:2,onInput:v=>onInput(v)}).box;
}
const ALREADY_ASKED="מי שכבר ביקש ממני את זה";
// Somebody who already came to them is a better start than any guess of ours.
const CAME_TO_THEM={paid:"כתבתם שכבר שילמו לכם. כדאי להתחיל ממי ששילם, או ממי ששאל אתכם על זה מאז.",asked:"כתבתם שכבר מבקשים מכם את זה. כדאי להתחיל ממי שביקש."};
/**
 * Under the buyer question: who already came to them, by their own words, and who runs the same kind of place they wrote about. The field stays empty until they press.
 * @param {HTMLElement} host
 * @param {{text:string,told?:""|"paid"|"asked",asks?:string,onUse:(who:string)=>void}} options
 */
export function renderLikePlaces(host,{text,told="",asks="",onUse}){
 const found=likePlaces(text);if(!found.length&&!told&&!asks)return null;
 const box=make(host,"div","","early-like"),came=!!asks||!!told;
 if(asks){said(box,"כתבתם: «"+asks+"». כדאי להתחיל משם.");press(box,ALREADY_ASKED,()=>onUse(ALREADY_ASKED),"secondary");}
 else if(told)make(box,"p",CAME_TO_THEM[told]);
 if(!found.length)return box;
 make(box,"p","כתבתם "+found.map(x=>"«"+x.word+"»").join(" ו")+". אפשר להתחיל "+(came?"גם ":"")+"ממי שעובד במקום דומה:","early-hint");
 for(const x of found)press(box,x.who,()=>onUse(x.who),"secondary");
 make(box,"p","זה רעיון שלנו. עוד לא ידוע אם הם צריכים את זה.","early-hint");
 return box;
}
/**
 * Someone told about another difficulty. It is written down here, stays in this tab, and becomes the situation to check next.
 * @param {HTMLElement} host
 * @param {(words:string)=>void} onUse
 */
export function renderOtherNeed(host,onUse){
 const box=make(host,"div","","early-other"),words=field(box,{label:"מה הוא אמר, במילים שלו",hint:"משפט אחד, בלי שם ובלי פרט שמזהה אותו. זה נשאר בדף הזה.",rows:2});
 press(box,"לבדוק את הבעיה הזאת במקום",()=>{const text=words.input.value.trim();if(!text){words.say("כתבו במשפט אחד מה הוא סיפר.",true);words.input.focus();return;}onUse(text);});
 return box;
}
// What to try first in the chosen way, for the line that closes the summary.
export function firstTest(plan){const w=plan&&wayById(plan.way);return w?"הבדיקה הראשונה: "+w.test+". ":"";}

// Beside "I want to change the direction": one thing in their own numbers to look at, so that the change has a subject. Whole sentences only, since nothing above explains them.
// What somebody already paid says the most. With no such price: the number that does not work out, or what the sum asks of the next buyer.
export function whyChange(plan,hours=true){
 const w=plan&&wayById(plan.way);if(!w)return "";
 const v=verdict(plan,w.id,hours);if(["missing","invalid"].includes(v.status))return "";
 const lines=(v.paid&&v.status!=="loss"?[v.paid]:hours&&["fits","work_only"].includes(v.status)?[v.buyer]:[v.say,v.turn]).filter(Boolean);
 return lines.length?"לפי החשבון שלכם: "+lines.join(" ")+" ":"";
}

// One question for the conversation that tells whether the chosen way fits the other side.
export function renderWayQuestion(host,plan){
 const w=plan&&wayById(plan.way);if(!w)return null;
 const box=make(host,"details","","clarity-secondary early-question");
 make(box,"summary","שאלה אחת לשיחה עצמה");said(box,w.ask,"ux-source-text");
 make(box,"p","התשובה תראה אם «"+w.label+"» מתאים להם, או שכדאי דרך אחרת.","early-hint");
 return box;
}

// Shown only where the price step is already open, or after somebody asked: the person's own numbers, and never written for them.
// What was really paid comes first. A price from customers that do not fit in the hours is not repeated here as if it were enough.
export function priceReminder(plan){
 if(!plan)return "";
 const w=wayById(plan.way),price=w&&requirements(plan,w.id,false).find(x=>x.key==="price"),lines=[];
 if(plan.paid)lines.push("על עבודה כזאת כבר שילמו לכם "+money(plan.paid)+" ("+KINDS.told+").");
 if(price){
  const input=inputFor(plan,w.id),over=scenario(input).status==="over_time",own=price.kind==="told",fitting=over&&!own?toFit(input).price:null;
  lines.push(fitting?"כדי להגיע לסכום שרציתם בשעות שיש לכם צריך "+money(fitting)+" ללקוח ("+KINDS.derived+")."
    :(own?"בחשבון שלכם כתבתם "+price.text+" ללקוח":"בחשבון שלכם יצא "+price.text+" ללקוח ("+KINDS[price.kind]+")")+(over?", וזה לא נכנס בשעות שיש לכם.":"."),
   (own?"זה מספר שלכם.":"זה מה שאתם צריכים.")+" מה הקונה ישלם עוד לא ידוע.");
 }
 return lines.join(" ");
}
