import test from "node:test";
import assert from "node:assert/strict";
import {localDate,shortlist,suggestedTopic,notices,topics,checked} from "../demand-sources.js";
import {assetNeed} from "../asset-assistance.js";
test("one record per official notice with date, scope and fit warning",()=>{
 assert.equal(new Set(notices.map(n=>n.url)).size,notices.length);
 for(const n of notices){
  assert.equal(new URL(n.url).protocol,"https:");
  assert.ok(n.org && n.scope && n.note && n.end>checked && (!n.start||n.start<n.end));
  assert.ok(topics.some(([key])=>key===n.topic));
 }
});
test("Jerusalem rollover, conservative deadline and no future snapshot",()=>{
 assert.equal(localDate(new Date("2026-12-16T22:01Z")),"2026-12-17");
 assert.equal(shortlist("web","2026-12-16").length,1);
 assert.deepEqual(shortlist("web","2026-12-17"),[]);
 assert.deepEqual(shortlist("web","2026-12-15"),[]);
 assert.deepEqual(shortlist("ai","2026-12-31"),[]);
});
test("unknown or ambiguous text leaves the user in control",()=>{
 assert.equal(suggestedTopic("בניית אתר תדמית"),"web");
 assert.equal(suggestedTopic("בניית אתר ושיווק דיגיטלי"),"");
 assert.equal(suggestedTopic("AI"),"");
 assert.equal(suggestedTopic("ניתוח נתונים"),"");
 assert.deepEqual(shortlist("other",checked),[]);
 assert.deepEqual(shortlist("ai",checked).map(n=>n.org),["משרד האוצר","בנק ישראל"]);
});
test("re-use public research gate only for commercial cases without access",()=>{
 const s={buyer:"עמותות",pain:"קושי בקליטת עובדים",evidence:"ניסיון קודם"};
 const j={access:"none",profile:{}};
 assert.equal(assetNeed(j,s),"pain");
 for(const patch of [{demand:"paid"},{access:"direct"},{supportMode:"practice"},{profile:{contact:{value:"blocked"}}},{profile:{goal:{status:"reported",value:"work"}}}])assert.notEqual(assetNeed({...j,...patch},s),"pain");
});
