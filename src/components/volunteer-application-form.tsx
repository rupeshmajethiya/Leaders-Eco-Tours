"use client";
import { useEffect, useId, useRef, useState } from "react";
import {
  GUARDIAN_CONSENT_TEXT,
  PRIVACY_CONSENT_TEXT,
  VOLUNTEER_ADULT_AGE,
  VOLUNTEER_INTEREST_OPTIONS,
  VOLUNTEER_MIN_AGE,
  volunteerApplicationSchema
} from "@/lib/volunteers/schema";

type FieldErrors = Record<string, string>;

export function VolunteerApplicationForm() {
  const id = useId();
  const [fullName, setFullName] = useState("");
  const [age, setAge] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("");
  const [experience, setExperience] = useState("");
  const [areasOfInterest, setAreasOfInterest] = useState<string[]>([]);
  const [motivation, setMotivation] = useState("");
  const [privacyConsent, setPrivacyConsent] = useState(false);

  // Conditional guardian consent state (mandatory when age is 16-17).
  const [guardianConsent, setGuardianConsent] = useState(false);
  const [guardianName, setGuardianName] = useState("");
  const [guardianRelationship, setGuardianRelationship] = useState("");
  const [guardianPhone, setGuardianPhone] = useState("");

  const [website, setWebsite] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [statusMessage, setStatusMessage] = useState("");

  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileError, setTurnstileError] = useState("");
  const turnstileRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);
  const submittingRef = useRef(false);
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";

  const parsedAge = Number(age);
  const requiresGuardianConsent =
    age.trim() !== "" &&
    Number.isInteger(parsedAge) &&
    parsedAge >= VOLUNTEER_MIN_AGE &&
    parsedAge < VOLUNTEER_ADULT_AGE;

  useEffect(() => {
    if (!siteKey || !turnstileRef.current) return;

    const renderWidget = () => {
      if (!window.turnstile || !turnstileRef.current || widgetIdRef.current) return;
      widgetIdRef.current = window.turnstile.render(turnstileRef.current, {
        sitekey: siteKey,
        size: "normal",
        callback: (token) => {
          setTurnstileToken(token);
          setTurnstileError("");
        },
        "expired-callback": () => setTurnstileToken(""),
        "error-callback": () => {
          setTurnstileToken("");
          setTurnstileError("Verification could not complete. Please retry the check.");
        }
      });
    };

    if (window.turnstile) {
      renderWidget();
      return;
    }

    const existing = document.querySelector<HTMLScriptElement>(
      'script[src*="challenges.cloudflare.com/turnstile"]'
    );
    if (existing) {
      existing.addEventListener("load", renderWidget);
      return () => existing.removeEventListener("load", renderWidget);
    }

    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    script.defer = true;
    script.addEventListener("load", renderWidget);
    document.head.appendChild(script);

    return () => {
      script.removeEventListener("load", renderWidget);
    };
  }, [siteKey]);

  const toggleInterest = (option: string) => {
    setAreasOfInterest((prev) =>
      prev.includes(option) ? prev.filter((item) => item !== option) : [...prev, option]
    );
    setErrors((prev) => {
      if (!prev.areasOfInterest) return prev;
      const next = { ...prev };
      delete next.areasOfInterest;
      return next;
    });
  };

  const resetForm = () => {
    setFullName("");
    setAge("");
    setPhone("");
    setEmail("");
    setCity("");
    setExperience("");
    setAreasOfInterest([]);
    setMotivation("");
    setPrivacyConsent(false);
    setGuardianConsent(false);
    setGuardianName("");
    setGuardianRelationship("");
    setGuardianPhone("");
    setWebsite("");
    setTurnstileToken("");
    if (widgetIdRef.current && window.turnstile) {
      window.turnstile.reset(widgetIdRef.current);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current) return;

    const payload = {
      fullName,
      age,
      phone,
      email,
      city,
      experience,
      areasOfInterest,
      motivation,
      privacyConsent,
      guardianConsent: requiresGuardianConsent ? guardianConsent : false,
      guardianName: requiresGuardianConsent ? guardianName : "",
      guardianRelationship: requiresGuardianConsent ? guardianRelationship : "",
      guardianPhone: requiresGuardianConsent ? guardianPhone : "",
      website
    };

    const parsed = volunteerApplicationSchema.safeParse(payload);
    const nextErrors: FieldErrors = {};
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const field = String(issue.path[0] ?? "general");
        if (!nextErrors[field]) nextErrors[field] = issue.message;
      }
    }

    // Zod skips .superRefine() when base field checks fail (e.g. invalid phone/email),
    // so validate conditional guardian fields explicitly so all errors show together.
    if (requiresGuardianConsent) {
      if (guardianName.trim().length < 2 && !nextErrors.guardianName) {
        nextErrors.guardianName = "Enter your parent or guardian's full name.";
      }
      if (guardianRelationship.trim().length < 2 && !nextErrors.guardianRelationship) {
        nextErrors.guardianRelationship = "Enter your relationship to the parent or guardian.";
      }
      const compactGuardian = guardianPhone.replace(/[\s-]/g, "");
      const localGuardian = compactGuardian.startsWith("+91")
        ? compactGuardian.slice(3)
        : compactGuardian;
      if (!/^[6-9]\d{9}$/.test(localGuardian) && !nextErrors.guardianPhone) {
        nextErrors.guardianPhone =
          "Enter a valid 10-digit Indian mobile number for your parent or guardian.";
      }
      if (!guardianConsent && !nextErrors.guardianConsent) {
        nextErrors.guardianConsent =
          "Parental or guardian consent is mandatory for applicants aged 16–17.";
      }
    }

    if (!parsed.success || Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setStatus("error");
      setStatusMessage("Please review the highlighted fields and try again.");
      return;
    }

    if (siteKey && !turnstileToken) {
      setTurnstileError("Please complete the verification check before submitting.");
      setStatus("error");
      setStatusMessage("Please complete the verification check before submitting.");
      return;
    }

    setErrors({});
    setStatus("submitting");
    setStatusMessage("");
    submittingRef.current = true;

    try {
      const res = await fetch("/api/volunteers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...parsed.data,
          website,
          turnstileToken: turnstileToken || undefined
        })
      });

      const body = (await res.json().catch(() => ({}))) as {
        id?: string;
        error?: string;
        fields?: Record<string, string>;
      };

      if (res.status === 429) {
        setStatus("error");
        setStatusMessage("Too many attempts. Please wait a few minutes and try again.");
        return;
      }

      if (!res.ok) {
        if (body.fields) {
          setErrors(body.fields);
          if (body.fields.turnstile) setTurnstileError(body.fields.turnstile);
        }
        setStatus("error");
        setStatusMessage(
          body.error === "validation"
            ? "Please check the highlighted fields and try again."
            : "We could not submit your application right now. Please try again shortly."
        );
        if (widgetIdRef.current && window.turnstile) {
          setTurnstileToken("");
          window.turnstile.reset(widgetIdRef.current);
        }
        return;
      }

      setStatus("success");
      setStatusMessage(
        "Thank you! Your volunteer application has been received. Our team will review it and reach out if there is a suitable opportunity."
      );
      resetForm();
    } catch {
      setStatus("error");
      setStatusMessage("Network error while submitting your application. Please try again.");
    } finally {
      submittingRef.current = false;
    }
  };

  return (
    <form className="enquiry-form volunteer-form" onSubmit={handleSubmit} noValidate>
      <div className="volunteer-form-head">
        <h2>Volunteer Application Form</h2>
        <p>
          Complete the details below to apply. Minimum age is {VOLUNTEER_MIN_AGE} years;
          applicants aged 16–17 must provide parental or guardian consent.
        </p>
      </div>

      {/* Honeypot field */}
      <div aria-hidden="true" style={{ position: "absolute", left: "-9999px", width: 1, height: 1, overflow: "hidden" }}>
        <label htmlFor={`${id}-website`}>Website</label>
        <input
          id={`${id}-website`}
          name="website"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      <div className="enquiry-grid">
        <div className="field">
          <label htmlFor={`${id}-fullName`}>Full Name *</label>
          <input
            id={`${id}-fullName`}
            name="fullName"
            type="text"
            autoComplete="name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            aria-invalid={Boolean(errors.fullName)}
            required
          />
          {errors.fullName && <p className="field-error" role="alert">{errors.fullName}</p>}
        </div>

        <div className="field">
          <label htmlFor={`${id}-age`}>Age *</label>
          <input
            id={`${id}-age`}
            name="age"
            type="number"
            min={VOLUNTEER_MIN_AGE}
            max={99}
            inputMode="numeric"
            value={age}
            onChange={(e) => {
              setAge(e.target.value);
              setErrors((prev) => {
                if (!prev.age) return prev;
                const next = { ...prev };
                delete next.age;
                return next;
              });
            }}
            aria-invalid={Boolean(errors.age)}
            required
          />
          {errors.age && <p className="field-error" role="alert">{errors.age}</p>}
        </div>

        <div className="field">
          <label htmlFor={`${id}-phone`}>Contact Number *</label>
          <input
            id={`${id}-phone`}
            name="phone"
            type="tel"
            autoComplete="tel"
            placeholder="10-digit Indian mobile number"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            aria-invalid={Boolean(errors.phone)}
            required
          />
          {errors.phone && <p className="field-error" role="alert">{errors.phone}</p>}
        </div>

        <div className="field">
          <label htmlFor={`${id}-email`}>Email Address *</label>
          <input
            id={`${id}-email`}
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={Boolean(errors.email)}
            required
          />
          {errors.email && <p className="field-error" role="alert">{errors.email}</p>}
        </div>

        <div className="field field-full">
          <label htmlFor={`${id}-city`}>City / Location *</label>
          <input
            id={`${id}-city`}
            name="city"
            type="text"
            autoComplete="address-level2"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            aria-invalid={Boolean(errors.city)}
            required
          />
          {errors.city && <p className="field-error" role="alert">{errors.city}</p>}
        </div>

        <div className="field field-full">
          <label htmlFor={`${id}-experience`}>Previous Volunteering or Relevant Experience</label>
          <textarea
            id={`${id}-experience`}
            name="experience"
            rows={3}
            placeholder="Optional — share any camp, event, teaching, sports, or outdoor experience."
            value={experience}
            onChange={(e) => setExperience(e.target.value)}
            aria-invalid={Boolean(errors.experience)}
          />
          {errors.experience && <p className="field-error" role="alert">{errors.experience}</p>}
        </div>

        <fieldset className="field field-full volunteer-interests">
          <legend>Areas of Interest *</legend>
          <div className="volunteer-checkbox-grid">
            {VOLUNTEER_INTEREST_OPTIONS.map((option) => (
              <label key={option} className="volunteer-check-item">
                <input
                  type="checkbox"
                  name="areasOfInterest"
                  value={option}
                  checked={areasOfInterest.includes(option)}
                  onChange={() => toggleInterest(option)}
                />
                <span>{option}</span>
              </label>
            ))}
          </div>
          {errors.areasOfInterest && (
            <p className="field-error" role="alert">{errors.areasOfInterest}</p>
          )}
        </fieldset>

        <div className="field field-full">
          <label htmlFor={`${id}-motivation`}>Why Would You Like to Volunteer with Us? *</label>
          <textarea
            id={`${id}-motivation`}
            name="motivation"
            rows={4}
            value={motivation}
            onChange={(e) => setMotivation(e.target.value)}
            aria-invalid={Boolean(errors.motivation)}
            required
          />
          {errors.motivation && <p className="field-error" role="alert">{errors.motivation}</p>}
        </div>
      </div>

      {requiresGuardianConsent && (
        <section className="volunteer-guardian-box" aria-labelledby={`${id}-guardian-heading`}>
          <h3 id={`${id}-guardian-heading`}>Parental / Guardian Consent (Required for Ages 16–17)</h3>
          <p className="volunteer-guardian-note">
            Because you are under 18 years old, a parent or legal guardian must provide their
            contact details and consent below. This is separate from the applicant privacy consent.
          </p>
          <div className="enquiry-grid">
            <div className="field">
              <label htmlFor={`${id}-guardianName`}>Parent / Guardian Full Name *</label>
              <input
                id={`${id}-guardianName`}
                name="guardianName"
                type="text"
                value={guardianName}
                onChange={(e) => setGuardianName(e.target.value)}
                aria-invalid={Boolean(errors.guardianName)}
                required
              />
              {errors.guardianName && (
                <p className="field-error" role="alert">{errors.guardianName}</p>
              )}
            </div>

            <div className="field">
              <label htmlFor={`${id}-guardianRelationship`}>Relationship to Applicant *</label>
              <input
                id={`${id}-guardianRelationship`}
                name="guardianRelationship"
                type="text"
                placeholder="e.g. Mother, Father, Legal Guardian"
                value={guardianRelationship}
                onChange={(e) => setGuardianRelationship(e.target.value)}
                aria-invalid={Boolean(errors.guardianRelationship)}
                required
              />
              {errors.guardianRelationship && (
                <p className="field-error" role="alert">{errors.guardianRelationship}</p>
              )}
            </div>

            <div className="field field-full">
              <label htmlFor={`${id}-guardianPhone`}>Parent / Guardian Contact Number *</label>
              <input
                id={`${id}-guardianPhone`}
                name="guardianPhone"
                type="tel"
                placeholder="10-digit Indian mobile number"
                value={guardianPhone}
                onChange={(e) => setGuardianPhone(e.target.value)}
                aria-invalid={Boolean(errors.guardianPhone)}
                required
              />
              {errors.guardianPhone && (
                <p className="field-error" role="alert">{errors.guardianPhone}</p>
              )}
            </div>
          </div>

          <label className="consent-row volunteer-consent-row">
            <input
              type="checkbox"
              name="guardianConsent"
              checked={guardianConsent}
              onChange={(e) => setGuardianConsent(e.target.checked)}
              aria-invalid={Boolean(errors.guardianConsent)}
              required
            />
            <span>{GUARDIAN_CONSENT_TEXT} *</span>
          </label>
          {errors.guardianConsent && (
            <p className="field-error" role="alert">{errors.guardianConsent}</p>
          )}
        </section>
      )}

      <div className="volunteer-privacy-box">
        <label className="consent-row volunteer-consent-row">
          <input
            type="checkbox"
            name="privacyConsent"
            checked={privacyConsent}
            onChange={(e) => setPrivacyConsent(e.target.checked)}
            aria-invalid={Boolean(errors.privacyConsent)}
            required
          />
          <span>{PRIVACY_CONSENT_TEXT} *</span>
        </label>
        {errors.privacyConsent && (
          <p className="field-error" role="alert">{errors.privacyConsent}</p>
        )}
      </div>

      {siteKey && (
        <div className="turnstile-box">
          <div ref={turnstileRef} />
          {turnstileError && <p className="field-error" role="alert">{turnstileError}</p>}
        </div>
      )}

      {statusMessage && (
        <p
          className={status === "success" ? "volunteer-status is-success" : "volunteer-status is-error"}
          role="status"
          aria-live="polite"
        >
          {statusMessage}
        </p>
      )}

      <div className="volunteer-submit-row">
        <button
          type="submit"
          className="button"
          disabled={status === "submitting"}
        >
          {status === "submitting" ? "Submitting Application…" : "Submit Application"}
        </button>
      </div>
    </form>
  );
}
