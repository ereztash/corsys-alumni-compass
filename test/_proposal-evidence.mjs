// Demand experiment 01 needs three lines in app.js, and app.js is locked. Until the owner approves
// them they live as a second proposal, stacked on the early-value one:
// docs/release-readiness/proposals/demand-evidence.patch.
// This helper applies both proposals to the approved app.js in a temporary folder and hands back the
// result, so the browser tests and scripts/demand-batch.mjs walk the real route in both arms while the
// locked file in the repository stays byte for byte as approved. The day the owner applies the patch
// the helper notices the wiring and serves the approved file as it is.
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from "node:fs";
import {spawnSync} from "node:child_process";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
import {app as early} from "./_proposal.mjs";

export const PATCH=fileURLToPath(new URL("../docs/release-readiness/proposals/demand-evidence.patch",import.meta.url));
export const wired=/demand-evidence-view\.js/.test(early);

function applied(){
 const dir=mkdtempSync(join(tmpdir(),"compass-evidence-"));
 try{
  writeFileSync(join(dir,"app.js"),early);
  const run=spawnSync("git",["-c","core.autocrlf=false","apply",PATCH],{cwd:dir,encoding:"utf8"});
  if(run.status!==0)throw Error("the evidence proposal no longer fits app.js with the early-value proposal: "+(run.stderr||run.error?.message));
  return readFileSync(join(dir,"app.js"),"utf8");
 }finally{rmSync(dir,{recursive:true,force:true});}
}

export const app=wired?early:applied();
export const proposed={instead:{"/app.js":app}};
