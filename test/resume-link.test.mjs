import test from "node:test";
import assert from "node:assert/strict";
import {encodeJourney,decodeJourney,portable} from "../resume-link.js";
// Invented case.
const j={origin:"existing",title:"סידור יומן",buyer:"מנהלות מרפאה קטנה",pain:"תורים שמתבטלים ברגע האחרון",deliverable:"סדר תזכורות לשבוע אחד",purpose:"offer",supportMode:"grounded",supportEvidence:"סידרתי יומן תורים במרפאה",demand:"unknown",ability:"tested",access:"direct",price:"450",outreach:"היי",confirmed:true};
test("a journey survives the link, compressed and plain",async()=>{
 for(const compress of [true,false]){const link=await encodeJourney(j,{compress});assert.match(link,/^#c=[zb][A-Za-z0-9_-]+$/);assert.deepEqual(await decodeJourney(link),j);}
});
test("a link stays short enough to paste",async()=>assert.ok((await encodeJourney(j)).length<2000));
test("fields with addresses and unknown keys never travel",()=>{
 const out=portable({...j,market:{url:"https://example.test"},marketContext:[{url:"javascript:alert(1)"}],painMap:{},constructor:"x",evil:"y",access:"hacked",confirmed:"yes",title:7});
 for(const k of ["market","marketContext","painMap","evil","access","confirmed","title"])assert.ok(!Object.hasOwn(out,k),k);
 assert.ok(!Object.hasOwn(out,"constructor"));
 assert.equal(portable({...j,pain:"א".repeat(5000)}).pain.length,700);
});
test("the report travels only in its exact shape",()=>{
 const good={scope:["א","ב","ג"],purpose:"offer",response:"meeting",status:"reported_sent"};
 assert.deepEqual(portable({...j,priorAction:{...good,extra:1}}).priorAction,good);
 for(const bad of ["x",{...good,scope:["א"]},{...good,status:"sent"},{...good,response:{}},{...good,purpose:null}])assert.ok(!portable({...j,priorAction:bad}).priorAction);
});
test("a broken or crafted link is refused quietly",async()=>{
 const link=await encodeJourney(j),b=s=>"#c=b"+Buffer.from(s).toString("base64url");
 for(const h of ["","#c=","#c=z","#c=z%%%","#x="+link.slice(3),link.slice(0,40),"#c=q"+link.slice(4),"#c=b"+"A".repeat(30000),b("null"),b("[]"),b("{}"),b('{"__proto__":{"confirmed":true}}'),b(JSON.stringify({...j,confirmed:false}))])assert.equal(await decodeJourney(h),null,h.slice(0,40));
});
test("a small link cannot unpack into a huge text",async()=>{
 const big=new Blob([JSON.stringify({...j,title:"א".repeat(400000)})]).stream().pipeThrough(new CompressionStream("deflate-raw"));
 const h="#c=z"+Buffer.from(await new Response(big).arrayBuffer()).toString("base64url");
 assert.ok(h.length<24000);assert.equal(await decodeJourney(h),null);
});
