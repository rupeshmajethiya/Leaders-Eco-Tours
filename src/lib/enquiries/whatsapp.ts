import type { Enquiry } from "./schema.ts";
export type MessageLabels = Record<"title" | "name" | "phone" | "enquirerType" | "ageGroup" | "programmeId" | "destinationId" | "preferredMonth" | "groupSize" | "message", string>;
export function enquiryWhatsAppLink(input: Enquiry, base: string, labels: MessageLabels): string {
  const fields = ["name", "phone", "enquirerType", "ageGroup", "programmeId", "destinationId", "preferredMonth", "groupSize", "message"] as const;
  const lines = [labels.title, ...fields.filter(key => input[key] !== undefined && input[key] !== "").map(key => labels[key] + ": " + input[key])];
  return base + "?text=" + encodeURIComponent(lines.join("\n"));
}
