// Approve screenshot candidates as visual baselines. A person runs this after looking at the
// candidates and their diffs; it refuses to run in CI so automation cannot bless a regression.
//
//   node scripts/visual-approve.mjs --from test-results/visual/linux-chrome159 --by "<name>" \
//     --reason "<why this look is correct>" [--shots a,b] [--owner]
//
// --from   a candidate folder written by test/visual-regression.test.mjs (local, or a CI artifact)
// --owner  only when the owner approved these screens; required before they guard main
import {readFileSync,writeFileSync,mkdirSync,copyFileSync,existsSync} from "node:fs";
import {createHash} from "node:crypto";
import {fileURLToPath} from "node:url";

if(process.env.CI||process.env.GITHUB_ACTIONS){console.error("Refused: baselines are approved by a person, not in CI.");process.exit(2)}
const arg=n=>{const i=process.argv.indexOf("--"+n);return i>0?process.argv[i+1]:undefined};
const from=arg("from"),by=arg("by"),reason=arg("reason"),only=arg("shots")?.split(","),owner=process.argv.includes("--owner");
const root=fileURLToPath(new URL("../",import.meta.url));
// --existing <set> --owner: the owner approves baselines already in the repo, exactly as they are. Each file must still
// match the hash in the manifest, so this cannot approve a picture nobody looked at. The first approval is kept.
const existing=arg("existing");
if(existing){
 if(!owner||!by||!reason){console.error("Usage: --existing <set> --owner --by <name> --reason <text> [--shots a,b]");process.exit(2)}
 const manifestPath=root+"test/visual/manifest.json",manifest=JSON.parse(readFileSync(manifestPath,"utf8")),set=manifest.baselines[existing];
 if(!set){console.error("no baseline set "+existing);process.exit(1)}
 for(const [name,e] of Object.entries(set.shots)){
  if(only&&!only.includes(name))continue;
  const hash=createHash("sha256").update(readFileSync(root+"test/visual/"+existing+"/"+name+".png")).digest("hex");
  if(hash!==e.sha256){console.error(existing+"/"+name+": file differs from the approved hash");process.exit(1)}
  Object.assign(e,{ownerApproved:true,ownerApprovedBy:by,ownerApprovedAt:new Date().toISOString().slice(0,10),ownerReason:reason});
  console.log("owner approved "+existing+"/"+name+" "+hash.slice(0,12));
 }
 writeFileSync(manifestPath,JSON.stringify(manifest,null,1)+"\n");process.exit(0);
}
if(!from||!by||!reason){console.error("Usage: --from <candidate folder> --by <name> --reason <text> [--shots a,b] [--owner]");process.exit(2)}
const meta=JSON.parse(readFileSync(from+"/meta.json","utf8"));
const manifestPath=root+"test/visual/manifest.json";
const manifest=JSON.parse(readFileSync(manifestPath,"utf8"));
const set=(manifest.baselines[meta.key]??={chrome:meta.chrome,shots:{}});
set.chrome=meta.chrome;
const dir=root+"test/visual/"+meta.key+"/";mkdirSync(dir,{recursive:true});
for(const [name,m] of Object.entries(meta.shots)){
 if(only&&!only.includes(name))continue;
 const src=from+"/"+name+".actual.png";if(!existsSync(src)){console.error("missing "+src);process.exit(1)}
 const hash=createHash("sha256").update(readFileSync(src)).digest("hex");
 if(hash!==m.sha256){console.error(name+": candidate changed after the run that wrote it");process.exit(1)}
 const prev=set.shots[name];
 copyFileSync(src,dir+name+".png");
 set.shots[name]={sha256:hash,approvedBy:by,approvedAt:new Date().toISOString().slice(0,10),reason,ownerApproved:owner,
  ...(prev?{replaced:prev.sha256.slice(0,12),changedPixels:m.changed}:{})};
 console.log((prev?"replaced ":"added ")+meta.key+"/"+name+(prev?" ("+m.changed+" pixels changed)":""));
}
writeFileSync(manifestPath,JSON.stringify(manifest,null,1)+"\n");
