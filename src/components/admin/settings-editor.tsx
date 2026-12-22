"use client";
import { useState, useTransition } from "react";
import { saveSettingsAction, type ActionState } from "@/app/admin/actions";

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
};

export function SettingsEditor({ initial }: { initial: SettingsModel }) {
  const [form, setForm] = useState<SettingsModel>(initial);
  const [msg, setMsg] = useState<ActionState | null>(null);
  const [pending, startTransition] = useTransition();

  const updatePoint = (idx: number, patch: Partial<SafetyPointModel>) => {
    setForm((prev) => ({
      ...prev,
      safety_points: prev.safety_points.map((pt, i) => (i === idx ? { ...pt, ...patch } : pt))
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await saveSettingsAction(form);
      setMsg(res);
    });
  };

  return (
    <form onSubmit={handleSubmit} className="admin-stack">
      <section className="admin-panel">
        <h2>Brand & contact details</h2>
        <div className="admin-form-grid">
          <label>
            Business name
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </label>
          <label>
            Tagline
            <input value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} required />
          </label>
          <label className="admin-full">
            Hero line
            <textarea rows={2} value={form.hero_line} onChange={(e) => setForm({ ...form, hero_line: e.target.value })} />
          </label>
          <label>
            Phone display
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required />
          </label>
          <label>
            Call link (tel:)
            <input value={form.phone_href} onChange={(e) => setForm({ ...form, phone_href: e.target.value })} required />
          </label>
          <label className="admin-full">
            WhatsApp link
            <input type="url" value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} required />
          </label>
          <label>
            Email (leave blank to hide)
            <input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </label>
          <label>
            Business address (leave blank to hide)
            <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </label>
        </div>
      </section>

      <section className="admin-panel">
        <h2>Social links (optional)</h2>
        <div className="admin-form-grid">
          <label>
            Instagram URL
            <input value={form.social_instagram} onChange={(e) => setForm({ ...form, social_instagram: e.target.value })} />
          </label>
          <label>
            Facebook URL
            <input value={form.social_facebook} onChange={(e) => setForm({ ...form, social_facebook: e.target.value })} />
          </label>
          <label>
            YouTube URL
            <input value={form.social_youtube} onChange={(e) => setForm({ ...form, social_youtube: e.target.value })} />
          </label>
        </div>
      </section>

      <section className="admin-panel">
        <div className="admin-panel-head">
          <h2>Safety points</h2>
          <button
            type="button"
            className="admin-link-btn"
            onClick={() =>
              setForm((prev) => ({
                ...prev,
                safety_points: [
                  ...prev.safety_points,
                  { id: `point-${Date.now().toString(36)}`, text: "", placement: "safety" }
                ]
              }))
            }
          >
            + Add point
          </button>
        </div>

        <div className="admin-days-list">
          {form.safety_points.map((pt, idx) => (
            <div key={pt.id} className="admin-day-card">
              <div className="admin-form-grid">
                <label className="admin-full">
                  Statement
                  <input value={pt.text} onChange={(e) => updatePoint(idx, { text: e.target.value })} required />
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
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        safety_points: prev.safety_points.filter((_, i) => i !== idx)
                      }))
                    }
                  >
                    Remove
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {msg && (
        <p className={msg.ok ? "admin-success" : "admin-error"} role="status">
          {msg.message}
        </p>
      )}

      <div>
        <button type="submit" className="button" disabled={pending}>
          {pending ? "Saving settings…" : "Save & publish settings"}
        </button>
      </div>
    </form>
  );
}
