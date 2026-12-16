import { createHmac, randomBytes } from "node:crypto";
const localSalt = randomBytes(32);

/*
 * Daily limits, kept in the memory of the running instance.
 * What a visitor typed is never kept here, and neither is their address:
 * only a one-way hash that changes every day.
 *
 * Memory is per instance, so these limits are a brake, not a wall. The hard ceiling
 * is the spend limit on the Anthropic workspace that owns the key.
 */

export const PER_VISITOR_DAILY = Number(process.env.COMPASS_PER_VISITOR || 5);
/** Short answers are read one at a time, so they have their own count and never use up the visitor's full readings. */
export const PER_VISITOR_READS = Number(process.env.COMPASS_PER_VISITOR_READS || 20);
export const DAILY_BUDGET_USD = Number(process.env.COMPASS_DAILY_USD || 3);

const counters = new Map();
let spend = { day: "", usd: 0, runs: 0 };
const reservations=new Map();

/** The day turns at midnight UTC (02:00 Israel time in winter), like the pain map. */
export function dayKey(now = new Date()) {
  return now.toISOString().slice(0, 10);
}

export function hashVisitor(address, now = new Date()) {
  const salt = process.env.COMPASS_SALT || localSalt;
  return createHmac("sha256",salt).update(`${dayKey(now)}|${address}`).digest("hex").slice(0, 24);
}

/** Counts this attempt and says whether the visitor is still under the daily limit. */
export function allowVisitor(visitor, now = new Date(), limit = PER_VISITOR_DAILY) {
  const day = dayKey(now);
  for (const k of counters.keys()) if (!k.startsWith(day)) counters.delete(k);
  const key = `${day}|${visitor}`;
  const n = counters.get(key) || 0;
  if (n >= limit) return false;
  counters.set(key, n + 1);
  return true;
}

export function spentToday(now = new Date()) {
  return spend.day === dayKey(now) ? spend.usd : 0;
}

export function addSpend(usd, now = new Date()) {
  const day = dayKey(now);
  if (spend.day !== day) spend = { day, usd: 0, runs: 0 };
  spend.usd += usd;
  spend.runs += 1;
}

export function reserveSpend(usd, now=new Date()) {
 const day=dayKey(now),pending=reservations.get(day)||0;
 if(!Number.isFinite(usd)||usd<0||spentToday(now)+pending+usd>DAILY_BUDGET_USD)return null;
 reservations.set(day,pending+usd);let done=false;
 return ()=>{if(done)return;done=true;const left=(reservations.get(day)||0)-usd;if(left<=1e-9)reservations.delete(day);else reservations.set(day,left);};
}
/** For tests only. */
export function resetLimits() {
  counters.clear();
  reservations.clear();
  spend = { day: "", usd: 0, runs: 0 };
}
