/** Paid AI try-on photo (FASHN try-on v1.6, billed per generated image). Server only. */
export const FASHN_URL = "https://api.fashn.ai/v1";
/** About 3 MB of base64: enough for the 1280px JPEG the fitting room sends. */
export const MAX_PHOTO_CHARS = 4_000_000;
const LIMIT = 6, WINDOW = 10 * 60_000;
let runs: number[] = [];

/** Needs a key, and an explicit opt-in on a public production server. */
export function fashnEnabled(env: Record<string, string | undefined> = process.env) {
  if (!env.FASHN_API_KEY) return false;
  return env.NODE_ENV !== "production" || env.FASHN_PUBLIC === "on";
}

/** Per server instance: a brake on runaway spending, not a full abuse defence. */
export function allowRun(now: number) {
  runs = runs.filter((time) => now - time < WINDOW);
  if (runs.length >= LIMIT) return false;
  runs.push(now);
  return true;
}
