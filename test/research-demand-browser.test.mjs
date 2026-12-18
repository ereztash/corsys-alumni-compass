import test from 'node:test';
import assert from 'node:assert/strict';
import {walker,toDecision,skip} from './_walker.mjs';
const text='בניתי תהליך בקרת איכות למסמכים סרוקים עם בדיקת שדות ומפתוח, ומאז היו פחות שגיאות. אני רוצה להגיע ל-3000 שקל בחודש ויש לי 5 שעות בשבוע.';
test('real pilot journey consumes the reviewed research snapshot, preserves caveats, and supports opt-out',{skip,timeout:90000},async()=>{
 const w=await walker('pilot=1',{approved:false});
 // Freeze time in the browser, since the snapshot is intentionally time-limited.
 const freeze=()=>w.ev(`(()=>{const Native=Date;globalThis.Date=class extends Native{constructor(...args){super(...(args.length?args:['2026-12-18T11:00:00Z']));}static now(){return Native.parse('2026-12-18T11:00:00Z')}};return true;})()`);
 await freeze();await toDecision(w,{text,hard:'מפתוח לא מדויק'});
 assert.equal(await w.ev('document.querySelectorAll("#panel .research-demand").length'),1);
 assert.match(await w.text('.research-demand'),/שגיאות מפתוח חוזרות/);
 assert.match(await w.text('.research-demand'),/בירור בלבד/);
 await w.ev('document.querySelector(".research-demand details").open=true');
 assert.match(await w.text('.research-demand'),/תנאי סף/);
 assert.equal(await w.ev('document.querySelector(".research-demand a").href'),'https://mr.gov.il/ilgstorefront/he/p/4000625099');
 assert.equal(await w.net(),0);assert.deepEqual(w.b.consoleErrors,[]);
 await w.open('pilot=1&researchDemand=0');await freeze();await toDecision(w,{text,hard:'מפתוח לא מדויק'});
 assert.equal(await w.ev('document.querySelectorAll("#panel .research-demand").length'),0);
 assert.equal(await w.net(),0);
});
