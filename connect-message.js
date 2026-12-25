// The message a visitor sends to Erez from the connection page, and how it is read back.
// The page writes it and scripts/bridge.mjs reads it, so the labels live in one place.
const flat=(v,max)=>{const t=typeof v==="string"?v.replace(/\s+/g," ").trim():"";return t.length>max?t.slice(0,max-1)+"…":t;};
export const LABELS={need:{text:"מה שתקוע אצלי",line:"הבקשה שלי"},offer:{text:"מה אנשים מספרים לי",did:"מה כבר עשיתי",not:"למי זה פחות מתאים",line:"ההצעה שלי"}};
export const OPENING="היי ארז, הגעתי מדף החיבור במצפן.";
export const AGREE="מותר להראות את המילים האלה בלי השם שלי. לחבר אותי רק אחרי ששני הצדדים אמרו כן.";
const PICK={need:"אשמח להכיר את מי שסומן",offer:"אשמח להכיר את מי שכתב את"};
// wa.me carries the text in the address, where one Hebrew letter takes six characters.
const CAP={text:600,did:400,not:160,line:300};

/** Only what the visitor wrote or approved, one labelled line each. No name is asked for: WhatsApp already shows who sent it. */
export function messageToErez({side,text="",did="",not="",line="",pick=""}){
 const values={text,did,not,line},out=[OPENING];
 for(const [k,label] of Object.entries(LABELS[side])){const v=flat(values[k],CAP[k]);if(v)out.push(label+": "+v);}
 if(/^[a-z0-9]{3,12}$/.test(pick))out.push(PICK[side]+" "+pick+".");
 out.push(AGREE);
 return out.join("\n");
}
/** The same message back into fields, or null. Consent counts only when its line is still there, word for word. */
export function readMessage(raw){
 const lines=String(raw||"").replace(/[\u200e\u200f\u202a-\u202e]/g,"").split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
 const has=label=>lines.find(l=>l.startsWith(label+":"))?.slice(label.length+1).trim()||"";
 const side=has(LABELS.need.text)?"need":has(LABELS.offer.text)?"offer":null;if(!side)return null;
 const out={side,consent:lines.includes(AGREE)};
 for(const [k,label] of Object.entries(LABELS[side]))out[k]=has(label);
 const pick=lines.map(l=>l.startsWith(PICK[side])&&l.match(/([a-z0-9]{3,12})\.?$/)).find(Boolean);
 return {...out,pick:pick?pick[1]:""};
}
/** What the visitor can send to people they already know. */
export const friendMessage=(side,line,check="")=>side==="need"
 ?["אשמח לעזרה קטנה. אני מחפש/ת מישהו שכבר עשה דבר כזה:",flat(line,300),"עולה לך מישהו?",...(check?["השאלה שאני שואל/ת כל מי שמציע עזרה: "+flat(check,220)]:[])].join("\n")
 :["הנה משהו קטן שאני יודע/ת לעשות, וכבר עשיתי:",flat(line,300),"עולה לך מישהו שזה תקוע אצלו? אפשר להעביר לו את ההודעה, והוא יחליט אם לענות לי."].join("\n");
