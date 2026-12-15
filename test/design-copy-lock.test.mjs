import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";

const lock=JSON.parse(readFileSync(new URL("../docs/design-copy-lock.json",import.meta.url),"utf8"));
function blobSha(bytes){
 return createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex");
}
test("design-only copy and logic freeze: protected source files are byte-identical",()=>{
 assert.deepEqual(Object.keys(lock.sourceFiles).sort(),["api/_lib/engine.js","app.js","index.html"]);
 for(const [path,sha] of Object.entries(lock.sourceFiles)){
  const bytes=readFileSync(new URL("../"+path,import.meta.url));
  assert.equal(blobSha(bytes),sha,path+" changed. Design-only work must not revise copy/logic or rebaseline the lock.");
 }
});
test("copy lock detects a one-character change",()=>{
 const original=Buffer.from("לגלות מה אתם כבר יכולים להציע ללקוחות.");
 assert.notEqual(blobSha(original),blobSha(Buffer.from(original.toString().replace(".","?"))));
});
test("markup-only change keeps every visible word of index.html",()=>{
 const entry=lock.routeChoiceContainer;assert.ok(entry?.indexTextSha,"markup change must record the text hash it preserves");
 const text=readFileSync(new URL("../index.html",import.meta.url),"utf8").replace(/<[^>]+>/g," ").replace(/\s+/g," ").trim();
 assert.equal(createHash("sha1").update(text,"utf8").digest("hex"),entry.indexTextSha,"index.html copy changed inside a markup-only change");
});
