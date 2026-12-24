"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  saveSettingsAction,
  saveSettingsSectionAction,
  type ActionState
} from "@/app/admin/actions";
import type { NavigationLabels } from "@/lib/content/navigation";

export type SafetyPointModel = {
  id: string;
  text: string;
  placement: "safety" | "parent";
};

export type SettingsModel = {
  name: string;
  tagline: string;
  hero_line: string;
  phone: string;
  phone_href: string;
  whatsapp: string;
  email: string;
  address: string;
  social_instagram: string;
  social_facebook: string;
  social_youtube: string;
  safety_points: SafetyPointModel[];
  navigation_labels: NavigationLabels;
};

const NAV_FIELDS: Array<{ key: keyof NavigationLabels; label: string; hint: string }> = [
  { key: "programs", label: "Programs", hint: "Links to /camps" },
  { key: "destinations", label: "Destinations", hint: "Links to /destinations" },
  { key: "safety", label: "Safety", hint: "Links to /#safety" },
  { key: "contact", label: "Contact", hint: "Links to /#contact" },
  { key: "enquire", label: "Enquire Now", hint: "Header button linking to /#contact" }
];

export function SettingsEditor({ initial }: { initial: SettingsModel }) {
  const router = useRouter();
  const [form, setForm] = useState<SettingsModel>(initial);
  const [dirty, setDirty] = useState(false);

  const [allMsg, setAllMsg] = useState<ActionState | null>(null);
  const [brandMsg, setBrandMsg] = useState<ActionState | null>(null);
  const [socialsMsg, setSocialsMsg] = useState<ActionState | null>(null);
  const [navMsg, setNavMsg] = useState<ActionState | null>(null);
  const [safetyMsg, setSafetyMsg] = useState<ActionState | null>(null);

  const [pendingKey, setPendingKey] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const patchForm = (patch: Partial<SettingsModel>) => {
    setForm((prev) => ({ ...prev, ...patch }));
    setDirty(true);
    setAllMsg(null);
  };

  const patchNavLabel = (key: keyof NavigationLabels, value: string) => {
    setForm((prev) => ({
      ...prev,
      navigation_labels: { ...prev.navigation_labels, [key]: value }
    }));
    setDirty(true);
    setNavMsg(null);
    setAllMsg(null);
  };

  const validateNavLabels = (): string | null => {
    for (const field of NAV_FIELDS) {
      const value = form.navigation_labels[field.key].trim();
      if (!value) {
        return `${field.label} menu label cannot be blank.`;
      }
      if (value.length > 40) {
        return `${field.label} menu label must be 40 characters or fewer.`;
      }
    }
    return null;
  };

  const updatePoint = (idx: number, patch: Partial<SafetyPointModel>) => {
    setForm((prev) => ({
      ...prev,
      safety_points: prev.safety_points.map((pt, i) => (i === idx ? { ...pt, ...patch } : pt))
    }));
    setDirty(true);
    setSafetyMsg(null);
    setAllMsg(null);
  };

  const saveSection = (section: "brand" | "socials" | "safety" | "navigation") => {
    if (section === "navigation") {
      const validationError = validateNavLabels();
      if (validationError) {
        setNavMsg({ ok: false, message: validationError });
        return;
      }
    }
    setPendingKey(section);
    startTransition(async () => {
      try {
        const payload =
          section === "brand"
            ? {
                name: form.name,
                tagline: form.tagline,
                hero_line: form.hero_line,
                phone: form.phone,
                phone_href: form.phone_href,
                whatsapp: form.whatsapp,
                email: form.email,
                address: form.address
              }
            : section === "socials"
            ? {
                social_instagram: form.social_instagram,
                social_facebook: form.social_facebook,
                social_youtube: form.social_youtube
              }
            : section === "navigation"
            ? {
                navigation_labels: {
                  programs: form.navigation_labels.programs.trim(),
                  destinations: form.navigation_labels.destinations.trim(),
                  safety: form.navigation_labels.safety.trim(),
                  contact: form.navigation_labels.contact.trim(),
                  enquire: form.navigation_labels.enquire.trim()
                }
              }
            : { safety_points: form.safety_points };

        const res = await saveSettingsSectionAction(section, payload);
        if (section === "brand") setBrandMsg(res);
        if (section === "socials") setSocialsMsg(res);
        if (section === "navigation") setNavMsg(res);
        if (section === "safety") setSafetyMsg(res);
        if (res.ok) {
          setDirty(false);
          router.refresh();
        }
      } catch (err) {
        const fail: ActionState = {
          ok: false,
          message: err instanceof Error ? err.message : "Could not save right now."
        };
        if (section === "brand") setBrandMsg(fail);
        if (section === "socials") setSocialsMsg(fail);
        if (section === "navigation") setNavMsg(fail);
        if (section === "safety") setSafetyMsg(fail);
      } finally {
        setPendingKey(null);
      }
    });
  };

  const handleSaveAll = () => {
    const validationError = validateNavLabels();
    if (validationError) {
      setNavMsg({ ok: false, message: validationError });
      setAllMsg({ ok: false, message: validationError });
      return;
    }
    setPendingKey("all");
    startTransition(async () => {
      try {
        const res = await saveSettingsAction(form);
        setAllMsg(res);
        if (res.ok) {
          setDirty(false);
          router.refresh();
        }
      } catch (err) {
        setAllMsg({
          ok: false,
          message: err instanceof Error ? err.message : "Could not save settings."
        });
      } finally {
        setPendingKey(null);
      }
    });
  };

  const isBusy = pendingKey !== null;

  return (
    <div className="admin-stack">
      {/* Sticky top save bar — always reachable without scrolling */}
      <div className="admin-sticky-bar">
        <div className="admin-sticky-info">
          <span className={dirty ? "admin-dirty-pill" : "admin-saved-pill"}>
            {dirty ? "Unsaved changes" : "Up to date"}
          </span>
          <a href="/" target="_blank" rel="noreferrer" className="admin-link-btn">
            View live site ↗
          </a>
        </div>
        <button
          type="button"
          className="button"
          onClick={handleSaveAll}
          disabled={isBusy}
        >
          {pendingKey === "all" ? "Saving all…" : "Save all settings"}
        </button>
      </div>

      {allMsg && (
        <p className={allMsg.ok ? "admin-success" : "admin-error"} role="status">
          {allMsg.message}
        </p>
      )}

      {/* Section: Manage Website Navigation */}
      <section className="admin-panel" id="section-navigation">
        <div className="admin-panel-head">
          <h2>Manage Website Navigation</h2>
          <button
            type="button"
            className="admin-mini-btn is-primary"
            onClick={() => saveSection("navigation")}
            disabled={isBusy}
          >
            {pendingKey === "navigation" ? "Saving…" : "Save Changes"}
          </button>
        </div>

        <div className="admin-form-grid">
          {NAV_FIELDS.map((field) => {
            const value = form.navigation_labels[field.key];
            const isBlank = value.trim().length === 0;
            return (
              <label key={field.key}>
                {field.label} ({field.hint})
                <input
                  type="text"
                  maxLength={40}
                  required
                  aria-invalid={isBlank}
                  value={value}
                  onChange={(e) => patchNavLabel(field.key, e.target.value)}
                />
              </label>
            );
          })}
        </div>

        {navMsg && (
          <p className={navMsg.ok ? "admin-success" : "admin-error"} role="status">
            {navMsg.message}
          </p>
        )}
      </section>

      {/* Section 1: Brand & contact details */}
      <section className="admin-panel" id="section-brand">
        <div className="admin-panel-head">
          <h2>Brand & contact details</h2>
          <button
            type="button"
            className="admin-mini-btn is-primary"
            onClick={() => saveSection("brand")}
            disabled={isBusy}
          >
            {pendingKey === "brand" ? "Saving…" : "Save brand & contact"}
          </button>
        </div>

        <div className="admin-form-grid">
          <label>
            Business name
            <input value={form.name} onChange={(e) => patchForm({ name: e.target.value })} />
          </label>
          <label>
            Tagline
            <input value={form.tagline} onChange={(e) => patchForm({ tagline: e.target.value })} />
          </label>
          <label className="admin-full">
            Hero line
            <textarea rows={2} value={form.hero_line} onChange={(e) => patchForm({ hero_line: e.target.value })} />
          </label>
          <label>
            Phone display
            <input value={form.phone} onChange={(e) => patchForm({ phone: e.target.value })} />
          </label>
          <label>
            Call link (tel:)
            <input value={form.phone_href} onChange={(e) => patchForm({ phone_href: e.target.value })} />
          </label>
          <label className="admin-full">
            WhatsApp link
            <input value={form.whatsapp} onChange={(e) => patchForm({ whatsapp: e.target.value })} />
          </label>
          <label>
            Email (leave blank to hide)
            <input value={form.email} onChange={(e) => patchForm({ email: e.target.value })} />
          </label>
          <label>
            Business address (leave blank to hide)
            <input value={form.address} onChange={(e) => patchForm({ address: e.target.value })} />
          </label>
        </div>

        {brandMsg && (
          <p className={brandMsg.ok ? "admin-success" : "admin-error"} role="status">
            {brandMsg.message}
          </p>
        )}
      </section>

      {/* Section 2: Social links */}
      <section className="admin-panel" id="section-socials">
        <div className="admin-panel-head">
          <h2>Social links (optional)</h2>
          <button
            type="button"
            className="admin-mini-btn is-primary"
            onClick={() => saveSection("socials")}
            disabled={isBusy}
          >
            {pendingKey === "socials" ? "Saving…" : "Save social links"}
          </button>
        </div>

        <div className="admin-form-grid">
          <label>
            Instagram URL
            <input
              placeholder="https://instagram.com/..."
              value={form.social_instagram}
              onChange={(e) => patchForm({ social_instagram: e.target.value })}
            />
          </label>
          <label>
            Facebook URL
            <input
              placeholder="https://facebook.com/..."
              value={form.social_facebook}
              onChange={(e) => patchForm({ social_facebook: e.target.value })}
            />
          </label>
          <label>
            YouTube URL
            <input
              placeholder="https://youtube.com/..."
              value={form.social_youtube}
              onChange={(e) => patchForm({ social_youtube: e.target.value })}
            />
          </label>
        </div>

        {socialsMsg && (
          <p className={socialsMsg.ok ? "admin-success" : "admin-error"} role="status">
            {socialsMsg.message}
          </p>
        )}
      </section>

      {/* Section 3: Safety points */}
      <section className="admin-panel" id="section-safety">
        <div className="admin-panel-head">
          <h2>Safety points</h2>
          <div className="admin-toolbar-actions">
            <button
              type="button"
              className="admin-link-btn"
              onClick={() => {
                setForm((prev) => ({
                  ...prev,
                  safety_points: [
                    ...prev.safety_points,
                    { id: `point-${Date.now().toString(36)}`, text: "", placement: "safety" }
                  ]
                }));
                setDirty(true);
              }}
            >
              + Add point
            </button>
            <button
              type="button"
              className="admin-mini-btn is-primary"
              onClick={() => saveSection("safety")}
              disabled={isBusy}
            >
              {pendingKey === "safety" ? "Saving…" : "Save safety points"}
            </button>
          </div>
        </div>

        <div className="admin-days-list">
          {form.safety_points.map((pt, idx) => (
            <div key={pt.id} className="admin-day-card">
              <div className="admin-form-grid">
                <label className="admin-full">
                  Statement
                  <input value={pt.text} onChange={(e) => updatePoint(idx, { text: e.target.value })} />
                </label>
                <label>
                  Section
                  <select
                    value={pt.placement}
                    onChange={(e) => updatePoint(idx, { placement: e.target.value as "safety" | "parent" })}
                  >
                    <option value="safety">Safety checklist</option>
                    <option value="parent">Parent communication</option>
                  </select>
                </label>
                <div className="admin-inline-end">
                  <button
                    type="button"
                    className="admin-mini-btn is-danger"
                    onClick={() => {
                      setForm((prev) => ({
                        ...prev,
                        safety_points: prev.safety_points.filter((_, i) => i !== idx)
                      }));
                      setDirty(true);
                    }}
                  >
                    Remove
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {safetyMsg && (
          <p className={safetyMsg.ok ? "admin-success" : "admin-error"} role="status">
            {safetyMsg.message}
          </p>
        )}
      </section>
    </div>
  );
}
