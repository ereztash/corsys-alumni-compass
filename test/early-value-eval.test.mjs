// The frozen development cases run on every test run, with the thresholds that were written before the code.
// The holdout is not run here: it is read once, by hand, at the end (docs/release-readiness/economic-spec.md).
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import test from "node:test";
import {fileURLToPath} from "node:url";

const root=fileURLToPath(new URL("../",import.meta.url)),doc=name=>readFileSync(root+"docs/release-readiness/"+name,"utf8").replace(/\r\n/g,"\n");
const sha=text=>createHash("sha256").update(text).digest("hex");

test("the frozen cases meet the thresholds written before the code",()=>{
 const r=spawnSync(process.execPath,["scripts/early-value-eval.mjs","--check"],{cwd:root,encoding:"utf8",timeout:60000});
 assert.equal(r.status,0,r.stdout+r.stderr);
 assert.ok(!/MISS/.test(r.stdout),r.stdout);assert.match(r.stdout,/self_test: (\d+) \(threshold \1\)/,"every planted defect is noticed");
 assert.ok(!/holdout set|first answer, holdout/.test(r.stdout),"the holdout is not part of the test run");
});

test("the specification, the cases and the holdout are the ones that were frozen",()=>{
 for(const [name,start] of [["economic-spec.md","4ac94e40"],["scenarios-2026-12-17.json","12b2a6f7"],["holdout-2026-12-17.json","4326b9c4"]])assert.ok(sha(doc(name)).startsWith(start),name+" changed after it was frozen");
});
