/**
 * Minimal Resend HTTP client (no extra dependency needed).
 * Server-only. Skips silently when RESEND_API_KEY / ENQUIRY_ALERT_TO_EMAIL are unset.
 */
export async function sendAlertEmail(params: {
  subject: string;
  text: string;
}): Promise<{ sent: boolean; reason?: string }> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const to = process.env.ENQUIRY_ALERT_TO_EMAIL?.trim();
  const from = process.env.ENQUIRY_ALERT_FROM_EMAIL?.trim();

  if (!apiKey || !to || !from) {
    return { sent: false, reason: "not_configured" };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        from,
        to: to.split(",").map((addr) => addr.trim()).filter(Boolean),
        subject: params.subject,
        text: params.text
      })
    });
    return res.ok ? { sent: true } : { sent: false, reason: `http_${res.status}` };
  } catch {
    return { sent: false, reason: "network_error" };
  }
}
