import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import {readFileSync} from "node:fs";
import {priorActionPlan} from "../transition-ownership.js";
// Invented cases. These cover what would stop one of the first participants.
const app=readFileSync(new URL("../app.js",import.meta.url),"utf8");
const ctx=vm.createContext({priorActionPlan,priorOutcomeEnabled:()=>true});
vm.runInContext(app.slice(app.indexOf("const journeyState="),app.indexOf("function groupVisualMap("))+";globalThis.f={journeyState,journeyOutput,callScript,callText,ownDeed}",ctx);
const f=ctx.f,state=(extra={})=>Object.assign(f.journeyState({origin:"existing",buyer:"מנהלות מרפאה",deliverable:"סדר תזכורות לשבוע אחד",pain:"תורים שמתבטלים ברגע האחרון"}),{confirmed:true,supportMode:"grounded",supportEvidence:"סידרתי יומן תורים במרפאה. זה עזר לצוות.",access:"direct",demand:"unknown",ability:"untested",purpose:"offer",aiUse:""},extra);
const reported=(j,response)=>Object.assign(j,{priorAction:{scope:[j.buyer,j.pain,j.deliverable],purpose:"offer",response,status:"reported_sent"}});
test("talk asks about scope first and quotes a price only for a defined offer",()=>{
 const c=f.callScript(state());assert.equal(c.open,true);assert.match(c.ask,/מתמודדים/);assert.match(c.say,/עבור כמה אנשים ועד מתי/);
 assert.doesNotMatch(f.callText(c),/מחיר|____/);
 const scoped=f.callScript(state({demand:"asked",ability:"tested",scopeConfirmed:true,price:"450"}));
 assert.equal(scoped.open,false);assert.match(f.callText(scoped),/סדר תזכורות לשבוע אחד[.] המחיר הוא 450/);
});
test("no price sentence when practising, with no contact, or with no defined buyer",()=>{
 for(const x of [{supportMode:"practice"},{access:"none"},{confirmed:false}])assert.equal(f.callScript(state(x)),null,JSON.stringify(x));
});
test("after a report the sentence stays only while a talk is still ahead",()=>{
 for(const [r,has] of [["received",true],["meeting",true],["no_reply",false],["declined",false],["price_said",false]]){const j=reported(state(),r);if(!priorActionPlan(j))assert.fail("report not in scope: "+r);assert.equal(Boolean(f.callScript(j)),has,r);}
});
test("a draft opens with the person's own deed, word for word",()=>{
 const msg=f.journeyOutput(state()).msg;assert.ok(msg.startsWith("היי, סידרתי יומן תורים במרפאה. "),msg);assert.doesNotMatch(msg,/בוחן\/ת|₪|מחיר/);
});
test("an uncertain, transferred, paid or unchosen deed never enters the draft",()=>{
 for(const supportEvidence of ["הכנתי תוכנית הדרכה לעובדים חדשים. בעצם לא, את התוכנית כתב מישהו אחר","העברתי תוכנית של מישהו","רציתי לסדר את היומן במרפאה","הנחיתי סדנה ושילמו לי 400","קורס בניהול מרפאות","למדתי לסדר יומן תורים"]){const j=state({supportEvidence});assert.equal(f.ownDeed(j),"",supportEvidence);assert.ok(f.journeyOutput(j).msg.startsWith("היי, אני רוצה"),supportEvidence);}
 assert.equal(f.ownDeed(state({supportMode:"explore"})),"");
});
