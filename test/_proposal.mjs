// The new path is a proposal. app.js is locked, and docs/release-readiness/proposals/early-value.patch waits for the owner.
// The tests of that path run on a copy: the approved app.js with the patch applied in a temporary folder. The repository file
// is read and never written. Once the owner approves and the patch is applied, the same tests run on app.js itself.
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from "node:fs";
import {spawnSync} from "node:child_process";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath} from "node:url";

export const PATCH=fileURLToPath(new URL("../docs/release-readiness/proposals/early-value.patch",import.meta.url));
export const approved=readFileSync(new URL("../app.js",import.meta.url),"utf8");
/** true once app.js itself holds the new path */
export const wired=/from"\.\/early-value-view\.js|from "\.\/early-value-view\.js/.test(approved);
function applied(){
 const dir=mkdtempSync(join(tmpdir(),"compass-proposal-"));
 try{
  writeFileSync(join(dir,"app.js"),approved);
  const run=spawnSync("git",["-c","core.autocrlf=false","apply",PATCH],{cwd:dir,encoding:"utf8"});
  if(run.status!==0)throw Error("the proposal no longer fits the approved app.js: "+(run.stderr||run.error?.message));
  return readFileSync(join(dir,"app.js"),"utf8");
 }finally{rmSync(dir,{recursive:true,force:true});}
}
/** app.js as it would be with the proposal */
export const app=wired?approved:applied();
/** for openBrowser: the same page with the proposed app.js in place of the approved one */
export const proposed={instead:{"/app.js":app}};
