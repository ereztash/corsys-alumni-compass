// Before wiring, tests apply the proposal to an isolated copy. After wiring, test the actual app.js
// and reconstruct the pre-connection baseline by reversing the same patch on a temporary copy.
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
export const PATCH=fileURLToPath(new URL('../docs/release-readiness/proposals/early-value.patch',import.meta.url));
const current=readFileSync(new URL('../app.js',import.meta.url),'utf8');
export const wired=/from"\.\/early-value-view\.js|from "\.\/early-value-view\.js/.test(current);
function patched(reverse=false){
 const dir=mkdtempSync(join(tmpdir(),'compass-proposal-'));
 try{
  writeFileSync(join(dir,'app.js'),current);
  const run=spawnSync('git',['-c','core.autocrlf=false','apply',...(reverse?['-R']:[]),PATCH],{cwd:dir,encoding:'utf8'});
  if(run.status!==0)throw Error('Unable to reconstruct comparison path: '+(run.stderr||run.error?.message));
  return readFileSync(join(dir,'app.js'),'utf8');
 }finally{rmSync(dir,{recursive:true,force:true});}
}
export const approved=wired?patched(true):current;
export const app=wired?current:patched();
export const proposed=wired?{}:{instead:{'/app.js':app}};
export const baseline=wired?{instead:{'/app.js':approved}}:{};
