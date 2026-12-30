"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { submitEnquiry, type EnquirySaveReason } from "@/lib/enquiries/submit";
import { enquirySchema } from "@/lib/enquiries/schema";
import { enquiryWhatsAppLink } from "@/lib/enquiries/whatsapp";
import type { getEnquiryCopy, getSiteSettings } from "@/lib/content";
type Copy = Awaited<ReturnType<typeof getEnquiryCopy>>;
type Site = Awaited<ReturnType<typeof getSiteSettings>>;
type DropdownOption = { id: string; name: string };
type Programmes = DropdownOption[];
type Destinations = DropdownOption[];

declare global {
  interface Window {
    turnstile?: {
      render: (
        el: HTMLElement,
        opts: {
          sitekey: string;
          size?: "normal" | "compact" | "flexible";
          callback: (token: string) => void;
          "expired-callback"?: () => void;
          "timeout-callback"?: () => void;
          "error-callback"?: () => void;
        }
      ) => string;
      reset: (widgetId?: string) => void;
    };
  }
}

type FailureReason = EnquirySaveReason | "turnstile_unavailable";

export function EnquiryForm({ copy, site, programmes, destinations, mode, defaultDestinationId = "" }: {
  copy: Copy; site: Site; programmes: Programmes; destinations: Destinations; mode: "whatsapp" | "api"; defaultDestinationId?: string;
}) {
  const [kind, setKind] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error" | "whatsapp">("idle");
  const [saveOutcome, setSaveOutcome] = useState<"idle" | "saving" | "saved" | "failed">("idle");
  const [saveReason, setSaveReason] = useState<FailureReason | undefined>(undefined);
  const [link, setLink] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileUnavailable, setTurnstileUnavailable] = useState(false);
  const submittingRef = useRef(false);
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
        callback: (token) => {
          setTurnstileUnavailable(false);
          setTurnstileToken(token);
          setErrors((prev) => {
            if (!prev.turnstile) return prev;
            const next = { ...prev };
            delete next.turnstile;
            return next;
          });
        },
        "expired-callback": () => setTurnstileToken(""),
        "timeout-callback": () => setTurnstileToken(""),
        "error-callback": () => {
          setTurnstileToken("");
          setTurnstileUnavailable(true);
        }
      });
    };
    const onScriptError = () => {
      setTurnstileUnavailable(true);
    };
    if (window.turnstile) {
      mount();
      return;
    }
    const existing = document.querySelector<HTMLScriptElement>('script[data-turnstile="1"]');
    if (existing) {
      existing.addEventListener("load", mount);
      existing.addEventListener("error", onScriptError);
      return () => {
        existing.removeEventListener("load", mount);
        existing.removeEventListener("error", onScriptError);
      };
    }
    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    script.defer = true;
    script.dataset.turnstile = "1";
    script.addEventListener("load", mount);
    script.addEventListener("error", onScriptError);
    document.head.appendChild(script);
    return () => {
      script.removeEventListener("load", mount);
      script.removeEventListener("error", onScriptError);
    };
  }, [turnstileSiteKey]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) return;

    const form = event.currentTarget;
    const data = new FormData(form);
    const text = (key: string) => String(data.get(key) ?? "");
    const input = {
      name: text("name"),
      phone: text("phone"),
      enquirerType: text("enquirerType"),
      ageGroup: text("ageGroup"),
      programmeId: text("programmeId") || undefined,
      destinationId: text("destinationId") || undefined,
      preferredMonth: text("preferredMonth") || undefined,
      groupSize: text("groupSize") ? Number(text("groupSize")) : undefined,
      message: text("message") || undefined,
      consent: data.get("consent") === "on"
    };
    const parsed = enquirySchema.safeParse(input);
    const needsTurnstileToken = Boolean(turnstileSiteKey) && !turnstileToken && !turnstileUnavailable;

    if (!parsed.success || needsTurnstileToken) {
      const nextErrors: Record<string, string> = {};
      if (!parsed.success) {
        for (const issue of parsed.error.issues) {
          const key = String(issue.path[0] ?? "general");
          if (!(key in nextErrors)) {
            nextErrors[key] =
              key in copy.errors ? copy.errors[key as keyof typeof copy.errors] : copy.errors.general;
          }
        }
      }
      if (needsTurnstileToken) {
        nextErrors.turnstile = copy.errors.turnstile;
      }
      setErrors(nextErrors);
      setStatus("idle");
      setSaveOutcome("idle");
      setSaveReason(undefined);
      const first = Object.keys(nextErrors)[0];
      if (first === "turnstile") {
        turnstileRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      } else {
        form.querySelector<HTMLElement>('[name="' + first + '"]')?.focus();
      }
      return;
    }

    submittingRef.current = true;
    const waUrl = enquiryWhatsAppLink(parsed.data, site.whatsapp, copy.messageLabels);
    setErrors({});
    setLink(waUrl);
    setStatus("loading");
    setSaveOutcome("saving");
    setSaveReason(undefined);

    const skipApiForUnavailableTurnstile =
      Boolean(turnstileSiteKey) && !turnstileToken && turnstileUnavailable;

    // Start the keepalive save request before opening WhatsApp so tab-switching cannot drop it,
    // while keeping window.open() inside the direct user gesture.
    const savePromise = skipApiForUnavailableTurnstile
      ? null
      : submitEnquiry(input, {
          mode,
          whatsapp: site.whatsapp,
          labels: copy.messageLabels,
          turnstileToken: turnstileToken || undefined,
          website: text("website") || undefined
        });

    if (mode === "whatsapp") {
      window.open(waUrl, "_blank", "noopener,noreferrer");
    }

    try {
      if (!savePromise) {
        setStatus(mode === "api" ? "error" : "whatsapp");
        setSaveOutcome("failed");
        setSaveReason("turnstile_unavailable");
        return;
      }

      const res = await savePromise;

      if (res.status !== "whatsapp") {
        setStatus("idle");
        setSaveOutcome("idle");
        return;
      }

      if (mode === "api") {
        if (res.saved) {
          setStatus("success");
          setSaveOutcome("saved");
          form.reset();
          setKind("");
        } else {
          setStatus("error");
          setSaveOutcome("failed");
          setSaveReason(res.reason ?? "server");
        }
      } else {
        setStatus("whatsapp");
        setSaveOutcome(res.saved ? "saved" : "failed");
        setSaveReason(res.saved ? undefined : (res.reason ?? "server"));
      }
    } finally {
      submittingRef.current = false;
      if (widgetIdRef.current && window.turnstile) {
        window.turnstile.reset(widgetIdRef.current);
        setTurnstileToken("");
      }
    }
  }

  const getWhatsAppFailurePrefix = (reason?: FailureReason) => {
    if (reason === "rate_limited") return copy.whatsappStatus.rateLimitedPrefix;
    if (reason === "turnstile" || reason === "turnstile_unavailable") {
      return copy.whatsappStatus.turnstileNotSavedPrefix;
    }
    return copy.whatsappStatus.notSavedPrefix;
  };

  const getApiFailurePrefix = (reason?: FailureReason) => {
    if (reason === "rate_limited") return copy.rateLimitedPrefix;
    if (reason === "turnstile" || reason === "turnstile_unavailable") return copy.apiTurnstilePrefix;
    return copy.failurePrefix;
  };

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
      <label><span>{copy.fields.preferredMonth} <span className="opt-label">({copy.optional})</span></span><input {...attrs("preferredMonth")} type="month" maxLength={32} />{error("preferredMonth")}</label>
      {kind === "school" && <label><span>{copy.fields.groupSize} <span className="opt-label">({copy.optional})</span></span><input {...attrs("groupSize")} type="number" min="1" max="1000" step="1" />{error("groupSize")}</label>}
      <label className="full-field"><span>{copy.fields.message} <span className="opt-label">({copy.optional})</span></span><textarea {...attrs("message")} maxLength={500} rows={3} />{error("message")}</label>
    </div>
    <div className="hp-field" aria-hidden="true">
      <label htmlFor="website">Website</label>
      <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
    </div>
    <div className="consent-field"><label><input {...attrs("consent")} type="checkbox" /><span>{copy.consent}</span></label>{error("consent")}</div>
    {turnstileSiteKey && <div className="turnstile-wrap"><div ref={turnstileRef} className="turnstile-box" />{error("turnstile")}</div>}
    <button className="button form-submit" type="submit" disabled={status === "loading"}>{status === "loading" ? copy.loading : mode === "whatsapp" ? copy.whatsappButton : copy.apiButton}</button>
    {mode === "whatsapp" && <p className="form-note">{copy.whatsappNote}</p>}
    <div aria-live="polite" className="form-status">
      {status === "loading" && mode === "whatsapp" && <p className="form-note">{copy.whatsappStatus.saving}</p>}
      {status === "success" && <p className="status-success">{copy.success}</p>}
      {status === "error" && (
        <>
          <p className="status-error">{getApiFailurePrefix(saveReason)} <a href={site.phoneHref}>{site.phone}</a>.</p>
          {link && <label className="fallback-link"><span>{copy.fallback}</span><input readOnly value={link} onFocus={e => e.target.select()} /><a href={link} target="_blank" rel="noreferrer">{copy.fallback}</a></label>}
        </>
      )}
      {status === "whatsapp" && link && (
        <>
          {saveOutcome === "saved" && <p className="status-success">{copy.whatsappStatus.saved}</p>}
          {saveOutcome === "failed" && (
            <p className="status-error">{getWhatsAppFailurePrefix(saveReason)} <a href={site.phoneHref}>{site.phone}</a>.</p>
          )}
          <label className="fallback-link"><span>{copy.fallback}</span><input readOnly value={link} onFocus={e => e.target.select()} /><a href={link} target="_blank" rel="noreferrer">{copy.fallback}</a></label>
        </>
      )}
    </div>
  </form>;
}
