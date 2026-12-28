import { enquirySchema, type Enquiry } from "./schema.ts";
import { enquiryWhatsAppLink, type MessageLabels } from "./whatsapp.ts";

type Options = {
  mode: "whatsapp" | "api";
  whatsapp: string;
  labels: MessageLabels;
  fetcher?: typeof fetch;
  turnstileToken?: string;
  website?: string;
  timeoutMs?: number;
};

export type SubmitResult =
  | { status: "whatsapp"; url: string; saved: boolean }
  | { status: "validation"; fields: Record<string, string> };

export async function submitEnquiry(input: unknown, options: Options): Promise<SubmitResult> {
  const parsed = enquirySchema.safeParse(input);
  if (!parsed.success) {
    return {
      status: "validation",
      fields: Object.fromEntries(parsed.error.issues.map((issue) => [String(issue.path[0]), "invalid"]))
    };
  }

  const url = enquiryWhatsAppLink(parsed.data, options.whatsapp, options.labels);
  const timeoutMs = options.timeoutMs ?? 5000;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let saved = false;
  try {
    const payload = {
      ...(parsed.data satisfies Enquiry),
      ...(options.turnstileToken ? { turnstileToken: options.turnstileToken } : {}),
      ...(options.website ? { website: options.website } : {})
    };
    const response = await (options.fetcher ?? fetch)("/api/enquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true,
      signal: controller.signal
    });
    if (response.status === 201) {
      const body = await response.json();
      saved = typeof body.id === "string";
    }
  } catch {
    // Best-effort save: never block or fail the primary WhatsApp enquiry flow.
    saved = false;
  } finally {
    clearTimeout(timer);
  }

  return { status: "whatsapp", url, saved };
}
