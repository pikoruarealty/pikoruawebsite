import { randomUUID } from "crypto";
import { after, NextRequest, NextResponse } from "next/server";
import { ZodError, type ZodTypeAny } from "zod";
import {
  discoverySchema,
  propertyEnquirySchema,
  callbackSchema,
  consultationSchema,
  contactSchema,
  usableEmail,
} from "@/lib/validations/lead";
import { withTransaction, toJson } from "@/lib/db";
import { resolvePhone } from "@/lib/phone";
import { getClientIdentifier, leadRateLimit } from "@/lib/rate-limit";
import { pushLeadToCrm } from "@/lib/crm-push";
import type { LeadSource } from "@/types";

const SCHEMAS: Record<string, ZodTypeAny> = {
  discovery: discoverySchema,
  enquiry: propertyEnquirySchema,
  callback: callbackSchema,
  consultation: consultationSchema,
  contact: contactSchema,
  popup: contactSchema,
};

export async function POST(req: NextRequest) {
  const ip = getClientIdentifier(req);
  const rl = leadRateLimit(ip);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please try again shortly." },
      {
        status: 429,
        headers: { "Retry-After": String(Math.ceil((rl.resetAt - Date.now()) / 1000)) },
      }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const raw = body as Record<string, unknown>;
  const source = (raw.source ?? "contact") as LeadSource;

  if (raw.honeypot && String(raw.honeypot).length > 0) {
    console.warn(`[leads/route] Dropped a ${String(source).slice(0, 20)} submission: hidden spam field was filled`);
    return NextResponse.json({ ok: true });
  }

  const schema = SCHEMAS[source];
  if (!schema) {
    return NextResponse.json({ error: "Unknown submission source" }, { status: 400 });
  }

  let data: Record<string, unknown>;
  try {
    data = schema.parse(withReadableContacts(raw)) as Record<string, unknown>;
  } catch (err) {
    if (err instanceof ZodError) {
      // Field names only, never what was typed: shows whether real visitors get stuck.
      const fields = [...new Set(err.issues.map((issue) => String(issue.path[0] ?? "form")))];
      console.warn(`[leads/route] Refused a ${source} submission, fields: ${fields.join(", ")}`);
      return NextResponse.json(
        { error: "Validation failed", fields: err.flatten().fieldErrors },
        { status: 422 }
      );
    }
    throw err;
  }

  try {
    const { leadId, isNew } = await saveLead(source, data, submissionIdOf(raw));
    // Runs after the response is sent, so the visitor never waits on the CRM.
    if (isNew) after(() => pushLeadToCrm(leadId));
    return NextResponse.json({ ok: true, leadId });
  } catch (err) {
    console.error("[leads/route] Failed to save lead:", err);
    return NextResponse.json(
      { error: "We couldn't save your request. Please try again or contact us on WhatsApp." },
      { status: 500 }
    );
  }
}

/**
 * Turns the typed phone numbers into +<country><number>, using the country the
 * form sent (picked by the visitor or implied by their time zone). Whatever the
 * team would otherwise not see (a second number in the box, an unreadable
 * WhatsApp number or email) is added to the message.
 */
function withReadableContacts(raw: Record<string, unknown>): Record<string, unknown> {
  const out = { ...raw };
  const notes: string[] = [];

  const phone = resolvePhone(raw.phone, raw.phoneCountry);
  if (phone) {
    out.phone = phone.number;
    if (phone.hadExtra) notes.push(`Phone as typed: ${String(raw.phone).slice(0, 80)}`);
  }
  if (typeof raw.whatsapp === "string" && raw.whatsapp.trim()) {
    const whatsapp = resolvePhone(raw.whatsapp, raw.phoneCountry);
    out.whatsapp = whatsapp?.number;
    if (!whatsapp) notes.push(`WhatsApp as typed: ${raw.whatsapp.trim().slice(0, 80)}`);
  }

  if (typeof raw.email === "string" && raw.email.trim() && !usableEmail(raw.email)) {
    notes.push(`Email as typed: ${raw.email.trim().slice(0, 120)}`);
  }

  if (notes.length > 0) {
    out.message = [...notes, typeof raw.message === "string" ? raw.message.trim() : ""].filter(Boolean).join("\n");
  }
  return out;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

/** The id the form made for this submission, so a retried request is stored once. */
function submissionIdOf(raw: Record<string, unknown>): string {
  return typeof raw.submissionId === "string" && UUID_RE.test(raw.submissionId) ? raw.submissionId : randomUUID();
}

/**
 * Writes the lead, its source-specific detail row, and the 'created' audit
 * event in one transaction. `is_hot` is computed by the set_is_hot trigger.
 * A second request with the same id changes nothing (`isNew` is false).
 */
async function saveLead(
  source: string,
  data: Record<string, unknown>,
  leadId: string
): Promise<{ leadId: string; isNew: boolean }> {
  const locations = Array.isArray(data.locations) ? (data.locations as string[]) : null;
  const message = [text(data.interest) && `Interest: ${text(data.interest)}`, text(data.message)]
    .filter(Boolean)
    .join("\n") || null;

  return withTransaction(async (client) => {
    const { rows } = await client.query<{ id: string }>(
      `INSERT INTO leads (
        source, name, phone, whatsapp, email, category, location, locations,
        budget_band, purpose, timeline, preferred_callback_time, property_ref,
        message, utm, consent, id
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
      ON CONFLICT (id) DO NOTHING
      RETURNING id`,
      [
        source,
        text(data.name),
        text(data.phone),
        text(data.whatsapp),
        text(data.email),
        text(data.category),
        locations?.[0] ?? null,
        locations,
        text(data.budgetBand),
        // Consultation uses its own purpose values (buy/sell/...), stored on the booking row.
        source === "consultation" ? null : text(data.purpose),
        text(data.timeline),
        text(data.preferredCallbackTime),
        text(data.propertyRef),
        message,
        // jsonb refuses the NUL character too.
        toJson(data.utm)?.replace(/\\u0000/g, "") ?? null,
        data.consent === true,
        leadId,
      ]
    );
    if (rows.length === 0) return { leadId, isNew: false };

    if (source === "enquiry") {
      await client.query(
        "INSERT INTO property_enquiries (lead_id, property_ref, message) VALUES ($1, $2, $3)",
        [leadId, text(data.propertyRef), text(data.message)]
      );
    } else if (source === "consultation") {
      await client.query(
        `INSERT INTO consultation_bookings (lead_id, preferred_date, preferred_time, purpose, notes)
         VALUES ($1, $2, $3, $4, $5)`,
        [leadId, text(data.preferredDate), text(data.preferredTimeSlot), text(data.purpose), text(data.notes)]
      );
    }

    await client.query(
      "INSERT INTO lead_events (lead_id, type, payload) VALUES ($1, 'created', $2)",
      [leadId, toJson({ source })]
    );

    return { leadId, isNew: true };
  });
}

/** Trimmed string or null — empty optional fields are stored as NULL. */
function text(value: unknown): string | null {
  if (typeof value !== "string") return null;
  // Postgres text can't hold the NUL character.
  const trimmed = value.replace(/\0/g, "").trim();
  return trimmed === "" ? null : trimmed;
}
