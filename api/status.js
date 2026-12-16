import { MODEL } from "./_lib/engine.js";
import {pilotEnabled} from "./value.js";
import { DAILY_BUDGET_USD, spentToday } from "./_lib/limits.js";

/** Tells whether the model can be reached right now. Reveals nothing else. */
export function GET() {
  const connected = pilotEnabled() && Boolean(process.env.ANTHROPIC_API_KEY); // Configuration only, not a provider health check.
  const open = connected && spentToday() < DAILY_BUDGET_USD;
  return new Response(JSON.stringify({ connected, open, model: MODEL }), {
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}
