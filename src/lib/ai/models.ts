/**
 * OpenRouter model ids, in one place.
 *
 * OpenRouter retires models without warning: `google/gemini-2.5-flash` started
 * returning 404 on 2 Dec 2026 and the automated blog failed every run until it
 * was replaced. Keep a second model in each list so a retirement degrades to
 * the fallback instead of stopping posting. Check the live list with
 * `curl -s https://openrouter.ai/api/v1/models` before changing these.
 */

/** Blog drafting and revision, in order of preference. `BLOG_AI_MODEL` overrides the first. */
export const BLOG_AI_MODELS = ["google/gemini-3.7-flash", "google/gemini-3.5-flash"] as const;

/** Admin helpers (SEO tags, alt text, WhatsApp greeting). Must accept images. */
export const ADMIN_AI_MODEL = "google/gemini-3.7-flash";

/** The models to try for a blog call: the env override (if any) first, then the defaults. */
export function blogModelChain(): string[] {
  const override = process.env.BLOG_AI_MODEL?.trim();
  const chain = override ? [override, ...BLOG_AI_MODELS] : [...BLOG_AI_MODELS];
  return [...new Set(chain)];
}

/**
 * True when OpenRouter refused the request because the model itself can't be
 * used (retired, unknown id, no provider serving it), so the next model in the
 * chain is worth trying. Auth, credit and rate-limit errors are not: those
 * would fail the same way on any model.
 */
export function isModelUnavailable(status: number, body: string): boolean {
  if (status === 404) return true;
  if (status === 400) return /not (a )?valid model|no longer available|model.*not (found|available)|no endpoints/i.test(body);
  return false;
}
