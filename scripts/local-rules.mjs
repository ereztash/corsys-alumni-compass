// Today's local rules, taken from the files as they are, so the test compares against the running code and not a copy.
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { matchFamily } from "../ai-demand.js";
import { contextMode, readProfile } from "../journey-profile.js";
import { ownParts } from "../transition-ownership.js";

export async function localRules() {
  const root = new URL("../", import.meta.url);
  const app = readFileSync(new URL("app.js", root), "utf8");
  const ctx = { URLSearchParams, location: { search: "" }, console };
  for (const m of app.matchAll(/^import\s*\{([^}]+)\}\s*from\s*"\.\/([^"]+)";/gm)) {
    const mod = await import(new URL(m[2], root));
    for (const part of m[1].split(",")) { const [name, as] = part.trim().split(/\s+as\s+/); if (name) ctx[(as || name).trim()] = mod[name.trim()]; }
  }
  vm.createContext(ctx);
  vm.runInContext(app.slice(app.indexOf("const FAMILIES="), app.indexOf("function groupVisualMap(")) + ";globalThis.rules={smallPartStep,buyerSpecified}", ctx);
  const { smallPartStep, buyerSpecified } = ctx.rules;
  const asksToChoose = smallPartStep("א ".repeat(60));
  return {
    /** The status today's code acts on. It has no way to say "answered something else" or "no answer". */
    reading(x) {
      const whole = { status: "one", pieces: [{ field: x.question, quote: x.text }] };
      if (x.question === "deliverable") return smallPartStep(x.text) === asksToChoose ? { status: "several", pieces: x.parts?.map((quote) => ({ field: x.question, quote })) || [] } : whole;
      if (x.question === "buyer") return buyerSpecified({ buyer: x.text }) ? whole : { status: "none", pieces: [] };
      if (x.question === "direction") {
        const o = ownParts(x.text);
        const pieces = [["buyer", o.audience], ["before", o.problem], ["deliverable", o.means]].filter(([, q]) => q).map(([field, quote]) => ({ field, quote }));
        return o.audience && o.problem ? { status: "one", pieces } : null;
      }
      return x.text.trim() ? whole : { status: "none", pieces: [] };
    },
    goal: (x) => contextMode(readProfile(x.text)),
    family: matchFamily,
  };
}
