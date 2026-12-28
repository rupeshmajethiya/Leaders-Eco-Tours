"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { submitEnquiry } from "@/lib/enquiries/submit";
import { enquirySchema } from "@/lib/enquiries/schema";
import { enquiryWhatsAppLink } from "@/lib/enquiries/whatsapp";
import type { getEnquiryCopy, getProgrammes, getDestinations, getSiteSettings } from "@/lib/content";
type Copy = Awaited<ReturnType<typeof getEnquiryCopy>>;
type Site = Awaited<ReturnType<typeof getSiteSettings>>;
type Programmes = Awaited<ReturnType<typeof getProgrammes>>;
type Destinations = Awaited<ReturnType<typeof getDestinations>>;

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, opts: { sitekey: string; size?: "normal" | "compact" | "flexible"; callback: (token: string) => void; "expired-callback"?: () => void }) => string;
      reset: (widgetId?: string) => void;
    };
  }
}

export function EnquiryForm({ copy, site, programmes, destinations, mode, defaultDestinationId = "" }: {
  copy: Copy; site: Site; programmes: Programmes; destinations: Destinations; mode: "whatsapp" | "api"; defaultDestinationId?: string;
}) {
  const [kind, setKind] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error" | "whatsapp">("idle");
  const [link, setLink] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const turnstileRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | undefined>(undefined);
  const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";

  useEffect(() => {
    if (!turnstileSiteKey || !turnstileRef.current) return;
    const mount = () => {
      if (!window.turnstile || !turnstileRef.current || widgetIdRef.current) return;
      widgetIdRef.current = window.turnstile.render(turnstileRef.current, {
        sitekey: turnstileSiteKey,
        size: "normal",
        callback: (token) => setTurnstileToken(token),
        "expired-callback": () => setTurnstileToken("")
      });
    };
    if (window.turnstile) {
      mount();
      return;
    }
    const existing = document.querySelector<HTMLScriptElement>('script[data-turnstile="1"]');
    if (existing) {
      existing.addEventListener("load", mount);
      return () => existing.removeEventListener("load", mount);
    }
    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    script.defer = true;
    script.dataset.turnstile = "1";
    script.addEventListener("load", mount);
    document.head.appendChild(script);
    return () => script.removeEventListener("load", mount);
  }, [turnstileSiteKey]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget; const data = new FormData(form);
    const text = (key: string) => String(data.get(key) ?? "");
    const input = {
      name: text("name"), phone: text("phone"), enquirerType: text("enquirerType"), ageGroup: text("ageGroup"),
      programmeId: text("programmeId") || undefined, destinationId: text("destinationId") || undefined,
      preferredMonth: text("preferredMonth") || undefined,
      groupSize: text("groupSize") ? Number(text("groupSize")) : undefined,
      message: text("message") || undefined, consent: data.get("consent") === "on"
    };
    const parsed = enquirySchema.safeParse(input);
    if (!parsed.success) {
      const fields = Object.fromEntries(parsed.error.issues.map(issue => [String(issue.path[0]), "invalid"]));
      setErrors(Object.fromEntries(Object.keys(fields).map(key => [key, key in copy.errors ? copy.errors[key as keyof typeof copy.errors] : copy.errors.general])));
      setStatus("idle");
      const first = Object.keys(fields)[0];
      form.querySelector<HTMLElement>('[name="' + first + '"]')?.focus();
      return;
    }

    // Start saving immediately with keepalive, then open WhatsApp synchronously
    // inside the user gesture to prevent popup blocking.
    const waUrl = enquiryWhatsAppLink(parsed.data, site.whatsapp, copy.messageLabels);
    setErrors({});
    setLink(waUrl);
    setStatus("whatsapp");
    const savePromise = submitEnquiry(input, {
      mode,
      whatsapp: site.whatsapp,
      labels: copy.messageLabels,
      turnstileToken: turnstileToken || undefined,
      website: text("website") || undefined
    });
    window.open(waUrl, "_blank", "noopener,noreferrer");

    await savePromise;
    if (widgetIdRef.current && window.turnstile) {
      window.turnstile.reset(widgetIdRef.current);
      setTurnstileToken("");
    }
  }
  const error = (key: string) => errors[key] && <span className="field-error" id={key + "-error"}>{errors[key]}</span>;
  const attrs = (key: string) => ({ name: key, id: key, "aria-invalid": !!errors[key], "aria-describedby": errors[key] ? key + "-error" : undefined });
  return <form className="enquiry-form" noValidate onSubmit={handleSubmit}>
    <h3>{copy.title}</h3>
    <div className="form-grid">
      <label>{copy.fields.name}<input {...attrs("name")} autoComplete="name" maxLength={80} />{error("name")}</label>
      <label>{copy.fields.phone}<input {...attrs("phone")} type="tel" autoComplete="tel" />{error("phone")}</label>
      <label>{copy.fields.enquirerType}<select {...attrs("enquirerType")} value={kind} onChange={e => setKind(e.target.value)}>
        <option value="">{copy.choose}</option>
        {Object.entries(copy.types).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>{error("enquirerType")}</label>
      <label>{copy.fields.ageGroup}<select {...attrs("ageGroup")} defaultValue="">
        <option value="">{copy.choose}</option>
        {Object.entries(copy.ages).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>{error("ageGroup")}</label>
      <label>{copy.fields.programmeId} ({copy.optional})<select {...attrs("programmeId")} defaultValue="">
        <option value="">{copy.choose}</option>{programmes.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select>{error("programmeId")}</label>
      <label>{copy.fields.destinationId} ({copy.optional})<select {...attrs("destinationId")} defaultValue={defaultDestinationId}>
        <option value="">{copy.choose}</option><option value="not-sure">{copy.unsure}</option>
        {destinations.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select>{error("destinationId")}</label>
      <label><span>{copy.fields.preferredMonth} <span className="opt-label">({copy.optional})</span></span><input {...attrs("preferredMonth")} type="month" />{error("preferredMonth")}</label>
      {kind === "school" && <label><span>{copy.fields.groupSize} <span className="opt-label">({copy.optional})</span></span><input {...attrs("groupSize")} type="number" min="1" max="1000" step="1" />{error("groupSize")}</label>}
      <label className="full-field"><span>{copy.fields.message} <span className="opt-label">({copy.optional})</span></span><textarea {...attrs("message")} maxLength={500} rows={3} />{error("message")}</label>
    </div>
    <div className="hp-field" aria-hidden="true">
      <label htmlFor="website">Website</label>
      <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
    </div>
    <div className="consent-field"><label><input {...attrs("consent")} type="checkbox" /><span>{copy.consent}</span></label>{error("consent")}</div>
    {turnstileSiteKey && <div ref={turnstileRef} className="turnstile-box" />}
    <button className="button form-submit" type="submit" disabled={status === "loading"}>{status === "loading" ? copy.loading : mode === "whatsapp" ? copy.whatsappButton : copy.apiButton}</button>
    {mode === "whatsapp" && <p className="form-note">{copy.whatsappNote}</p>}
    <div aria-live="polite" className="form-status">
      {status === "success" && <p className="status-success">{copy.success}</p>}
      {status === "error" && <p className="status-error">{copy.failurePrefix} <a href={site.phoneHref}>{site.phone}</a>.</p>}
      {status === "whatsapp" && link && <label className="fallback-link"><span>{copy.fallback}</span><input readOnly value={link} onFocus={e => e.target.select()} /><a href={link} target="_blank" rel="noreferrer">{copy.fallback}</a></label>}
    </div>
  </form>;
}

