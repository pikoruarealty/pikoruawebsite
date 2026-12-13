import { trackEvent } from "@/lib/analytics";
import { getLeadUtm } from "@/lib/attribution";
import { leadFieldErrors } from "@/lib/utils";

/**
 * Sends a lead form to /api/leads. Used by every lead form.
 *
 * A dropped connection, or the few seconds while a new version of the site
 * goes live, must not cost an enquiry: those are retried quietly with the same
 * submission id, so the server stores the lead once however often it arrives.
 */
export type LeadResult =
  | { ok: true }
  | {
      ok: false;
      message: string;
      fieldErrors: Record<string, string>;
      /** True when the visitor can't fix it by editing the form: offer WhatsApp. */
      failed: boolean;
    };

const RETRY_DELAYS_MS = [0, 2_000, 5_000, 8_000];
const TIMEOUT_MS = 20_000;

function newSubmissionId(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const hex = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

async function postOnce(body: string): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    return await fetch("/api/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      signal: controller.signal,
    });
  } finally {
    window.clearTimeout(timer);
  }
}

export async function submitLead(payload: Record<string, unknown>): Promise<LeadResult> {
  const source = String(payload.source ?? "contact");
  const body = JSON.stringify({ ...payload, utm: getLeadUtm(), submissionId: newSubmissionId() });

  let reason = "network";
  for (const delay of RETRY_DELAYS_MS) {
    if (delay > 0) await new Promise((resolve) => window.setTimeout(resolve, delay));

    let res: Response;
    try {
      res = await postOnce(body);
    } catch {
      reason = "network";
      continue;
    }
    if (res.ok) return { ok: true };
    reason = String(res.status);
    if (res.status >= 500) continue;

    const json: unknown = await res.json().catch(() => null);
    const fieldErrors = leadFieldErrors(json);
    const first = Object.values(fieldErrors)[0];
    trackEvent("lead_form_error", { lead_source: source, reason, fields: Object.keys(fieldErrors).join(",") });
    if (first) return { ok: false, message: first, fieldErrors, failed: false };
    break;
  }

  if (reason === "network" || Number(reason) >= 500) {
    trackEvent("lead_form_error", { lead_source: source, reason });
  }
  return {
    ok: false,
    message: "We couldn't send this just now. Your details are still here: please try again, or send them on WhatsApp.",
    fieldErrors: {},
    failed: true,
  };
}
