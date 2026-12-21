// The frozen release-readiness scenarios (docs/release-readiness/scenarios.json) stay green: no fabricated quote,
// no identifier in a draft, every check still catches its planted defect, and the pilot path keeps Gate B.
import test from "node:test";
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {mkdtempSync,readFileSync} from "node:fs";
import os from "node:os";
import path from "node:path";
import {fileURLToPath} from "node:url";
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
test("release-readiness scenarios meet their gate without fabrication or identifiers",()=>{
 const out=path.join(mkdtempSync(path.join(os.tmpdir(),"readiness-")),"r.json");
 const r=spawnSync(process.execPath,[path.join(root,"scripts/readiness-eval.mjs"),"--check","--out",out],{encoding:"utf8"});
 assert.equal(r.status,0,r.stdout+r.stderr);
 const report=JSON.parse(readFileSync(out,"utf8"));
 assert.equal(report.self_test.missed.length,0);
 assert.deepEqual([report.local.hardFail,report.model.hardFail],[[],[]]);
});
