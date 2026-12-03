/** Settings for the paid AI live try-on (Decart). Each second of video costs money. */
export const AI_MODEL = "lucy-vton-3.6";
export const AI_SESSION_SECONDS = 60;
const LIMIT = 5, WINDOW = 10 * 60_000;
let mints: number[] = [];

/** Needs a key. On a public production server it also needs an explicit opt-in, so a
 * deployment can't let strangers spend the owner's credits by accident. */
export function aiEnabled(env: Record<string, string | undefined> = process.env) {
  if (!env.DECART_API_KEY) return false;
  return env.NODE_ENV !== "production" || env.DECART_PUBLIC === "on";
}

/** Per server instance: a simple brake on runaway spending, not a full abuse defence. */
export function allowMint(now: number) {
  mints = mints.filter((time) => now - time < WINDOW);
  if (mints.length >= LIMIT) return false;
  mints.push(now);
  return true;
}
