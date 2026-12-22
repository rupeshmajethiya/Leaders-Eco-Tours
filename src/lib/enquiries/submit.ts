import { enquirySchema, type Enquiry } from "./schema.ts";
import { enquiryWhatsAppLink, type MessageLabels } from "./whatsapp.ts";
type Options = { mode: "whatsapp" | "api"; whatsapp: string; labels: MessageLabels; fetcher?: typeof fetch; turnstileToken?: string; website?: string };
export type SubmitResult =
  | { status: "whatsapp"; url: string }
  | { status: "success" }
  | { status: "validation"; fields: Record<string, string> }
  | { status: "error" };

export async function submitEnquiry(input: unknown, options: Options): Promise<SubmitResult> {
  const parsed = enquirySchema.safeParse(input);
  if (!parsed.success) return { status: "validation", fields: Object.fromEntries(parsed.error.issues.map(issue => [String(issue.path[0]), "invalid"])) };
  if (options.mode === "whatsapp") return { status: "whatsapp", url: enquiryWhatsAppLink(parsed.data, options.whatsapp, options.labels) };
  try {
    const payload = {
      ...(parsed.data satisfies Enquiry),
      ...(options.turnstileToken ? { turnstileToken: options.turnstileToken } : {}),
      ...(options.website ? { website: options.website } : {})
    };
    const response = await (options.fetcher ?? fetch)("/api/enquiries", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload)
    });
    if (response.status === 201) {
      const body = await response.json();
      return typeof body.id === "string" ? { status: "success" } : { status: "error" };
    }
    if (response.status === 400) {
      const body = await response.json();
      if (body.error === "validation" && body.fields && typeof body.fields === "object") return { status: "validation", fields: body.fields };
    }
    return { status: "error" };
  } catch { return { status: "error" }; }
}
