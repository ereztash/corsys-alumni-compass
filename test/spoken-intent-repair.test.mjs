import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import {readFileSync} from "node:fs";
const app=readFileSync(new URL("../app.js",import.meta.url),"utf8");
const c=vm.createContext({});
vm.runInContext(app.slice(app.indexOf("const VREL="),app.indexOf("const combineValue="))+app.slice(app.indexOf("const OUTCOMES="),app.indexOf("const selectedValue="))+";globalThis.f={deriveValue,discoveryRoute,spokenReview}",c);
const f=c.f;
const action="אספתי תשובות של עובדים ותיקים והפכתי אותן למדריך לנציגים חדשים.";
test("explicit retraction cannot preserve earlier claimed accomplishment",()=>{
 for(const tail of ["בעצם לא.","רגע, לא אני.","סליחה, לא עשיתי את זה.","למעשה לא בניתי את זה."]){
  const raw=action+" "+tail;
  assert.equal(f.discoveryRoute(raw),"clarify",raw);
  assert.equal(f.deriveValue(raw).length,0,raw);
  const r=f.spokenReview(raw);assert.equal(r.kind,"repair");assert.equal(r.action,"");assert.ok(raw.includes(r.excerpt));
 }
});
test("ordinary elaboration and negative outcome do not become a retraction",()=>{
 for(const tail of [""," כלומר, ריכזתי את הידע שלהם."," כאילו, זה היה חלק מהעבודה שלי."," בעצם לא עבד כמו שציפיתי."]){
  const raw=action+tail;assert.equal(f.discoveryRoute(raw),"direct",raw);
  assert.equal(f.spokenReview(raw),null,raw);assert.ok(f.deriveValue(raw).some(x=>x.id==="knowledge"));
 }
});
test("mixed agency preserves one exact candidate for explicit clarification, never for automatic inference",()=>{
 const raw="המנהל שלי עשה את המצגת. "+action;
 assert.equal(f.discoveryRoute(raw),"clarify");assert.equal(f.deriveValue(raw).length,0);
 const r=f.spokenReview(raw);assert.equal(r.kind,"mixed");assert.equal(r.action,action);assert.ok(raw.includes(r.excerpt));
});
test("no arbitrary selection of multiple actions, aspirations or reported third-party actions",()=>{
 for(const raw of ["המנהל שלי עשה את המצגת. "+action+" בדקתי נתונים.","המנהל שלי כתב מדריך. רציתי לבנות אפליקציה.","המנהל שלי כתב מדריך. לא אספתי תשובות."]){
  assert.equal(f.spokenReview(raw),null,raw);assert.equal(f.deriveValue(raw).length,0);
 }
});
test("an explicit correction takes precedence over any earlier draft action",()=>{
 const raw="המנהל שלי עשה את המצגת. "+action+" רגע, לא אני.";
 const r=f.spokenReview(raw);assert.equal(r.kind,"repair");assert.equal(r.action,"");assert.equal(f.deriveValue(raw).length,0);
});
