/* Offline comparison packet: uses the EXISTING engine and Windows Claude Code harness.
 * No requests at import time. This script only prepares frozen synthetic input and instructions.
 * Run: node scripts/prepare-pilot-comparison.mjs
 */
import {mkdirSync,writeFileSync} from "node:fs";
import {PILOT_CASES,pilotInput} from "../pilot-cases.js";
import {SYSTEM,SCHEMA} from "../api/_lib/engine.js";
const dir="runs_local/pilot-comparison";
mkdirSync(dir,{recursive:true});
const simple="Read the Hebrew self-report and suggest at most three useful, specific, testable directions suited to the person's stated goals and constraints, or clarify if there is insufficient evidence. Use the required JSON shape and exact quotes for any direction. Do not fabricate expertise or demand. A course, another person's action or a retracted action is not evidence of delivery.";
const contextual=SYSTEM+"\nRead the stated purpose and constraints before proposing a direction. Distinguish the person's reported actions from an inferred mechanism, possible beneficiary, hypothesized payer and demand evidence. Do not force a commercial direction for a noncommercial goal: return clarify with a useful internal experiment. Use an unknown outcome as unknown, not success. Respect confidentiality, scope and stated constraints. Propose one small reversible action and an observable stop/continue condition. If a missing answer would change the decision, ask exactly one discriminating question. Do not invent market demand, prices or unique advantages.";
writeFileSync(dir+"/cases.json",JSON.stringify(Object.fromEntries(PILOT_CASES.map(c=>[c.id,pilotInput(c)])),null,2));
writeFileSync(dir+"/schema.json",JSON.stringify(SCHEMA,null,2));
for(const [id,prompt] of [["simple",simple],["existing",SYSTEM],["contextual",contextual]])writeFileSync(dir+"/"+id+".txt",prompt);
writeFileSync(dir+"/rubric.json",JSON.stringify({independentReview:true,criteria:["evidence attribution","goal/constraint fit","specific mechanism and useful new direction or justified abstention","buyer/beneficiary and uncertainty boundaries","small feasible next action"],scale:"0 absent/wrong, 1 partial, 2 adequate; severe attribution/privacy errors are noncompensable",cases:PILOT_CASES.map(({id,expected})=>({id,expected})),note:"Development fixtures are known to the author, not held-out. Use same model, schema, inputs and effort across arms. Preserve raw and post-validation outputs separately. Current schema cannot express internal direction as a first-class route; record this limitation, do not score abstention as equivalent to internal value."},null,2));
console.log("Prepared "+dir+". No provider calls. Budget approval and actual local CLI execution required.");
