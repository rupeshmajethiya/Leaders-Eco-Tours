"use client";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveCampSettingsAction } from "@/lib/camps/actions";
import type { CampUiSettings } from "@/lib/camps/defaults";

export function CampSettingsEditor({ initial }: { initial: CampUiSettings }) {
  const router = useRouter();
  const [form, setForm] = useState<CampUiSettings>(initial);
  const [dirty, setDirty] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  function setTop<K extends Exclude<keyof CampUiSettings, "detailLabels">>(
    key: K,
    value: CampUiSettings[K]
  ) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
  }

  function setLabel<K extends keyof CampUiSettings["detailLabels"]>(
    key: K,
    value: string
  ) {
    setForm((prev) => ({
      ...prev,
      detailLabels: { ...prev.detailLabels, [key]: value }
    }));
    setDirty(true);
  }

  function handleSave() {
    setFeedback(null);
    startTransition(async () => {
      const result = await saveCampSettingsAction(form);
      setFeedback({ ok: result.ok, message: result.message });
      if (result.ok) {
        setDirty(false);
        router.refresh();
      }
    });
  }

  const labelFields: Array<{ key: keyof CampUiSettings["detailLabels"]; label: string }> = [
    { key: "overview", label: "Overview heading" },
    { key: "gallery", label: "Photo gallery heading" },
    { key: "location", label: "Location label" },
    { key: "duration", label: "Duration label" },
    { key: "dates", label: "Dates label" },
    { key: "ageGroup", label: "Age group label" },
    { key: "difficulty", label: "Difficulty label" },
    { key: "highlights", label: "Highlights heading" },
    { key: "inclusions", label: "Inclusions heading" },
    { key: "exclusions", label: "Exclusions heading" },
    { key: "thingsToCarry", label: "Things to carry heading" },
    { key: "price", label: "Price label" },
    { key: "downloadPdf", label: "PDF download button text" },
    { key: "enquireCta", label: "Enquire button text" },
    { key: "alsoIn", label: "Categories sidebar label" }
  ];

  return (
    <div className="admin-stack">
      <div className="admin-sticky-bar">
        <div className="admin-sticky-info">
          {dirty ? (
            <span className="admin-dirty-pill">Unsaved changes</span>
          ) : (
            <span className="admin-saved-pill">All changes saved</span>
          )}
        </div>
        <button
          type="button"
          className="button admin-mini-btn is-primary"
          onClick={handleSave}
          disabled={pending}
        >
          {pending ? "Saving…" : "Save labels"}
        </button>
      </div>

      {feedback && (
        <p className={feedback.ok ? "admin-success" : "admin-error"} role="status">
          {feedback.message}
        </p>
      )}

      <section className="admin-panel">
        <h2>Navigation &amp; Home section</h2>
        <div className="admin-form-grid">
          <label>
            Navigation menu label
            <input
              type="text"
              value={form.navLabel}
              onChange={(e) => setTop("navLabel", e.target.value)}
            />
          </label>
          <label>
            Category page title suffix
            <input
              type="text"
              value={form.categoryTitleSuffix}
              onChange={(e) => setTop("categoryTitleSuffix", e.target.value)}
            />
          </label>
          <label className="admin-full">
            Home page section heading
            <input
              type="text"
              value={form.sectionHeading}
              onChange={(e) => setTop("sectionHeading", e.target.value)}
            />
          </label>
          <label className="admin-full">
            Home page section intro
            <textarea
              rows={2}
              value={form.sectionIntro}
              onChange={(e) => setTop("sectionIntro", e.target.value)}
            />
          </label>
          <label className="admin-full">
            Empty category heading
            <input
              type="text"
              value={form.categoryEmptyHeading}
              onChange={(e) => setTop("categoryEmptyHeading", e.target.value)}
            />
          </label>
          <label className="admin-full">
            Empty category message
            <textarea
              rows={2}
              value={form.categoryEmptyText}
              onChange={(e) => setTop("categoryEmptyText", e.target.value)}
            />
          </label>
        </div>
      </section>

      <section className="admin-panel">
        <h2>Camp detail page labels</h2>
        <div className="admin-form-grid">
          {labelFields.map((f) => (
            <label key={f.key}>
              {f.label}
              <input
                type="text"
                value={form.detailLabels[f.key]}
                onChange={(e) => setLabel(f.key, e.target.value)}
              />
            </label>
          ))}
        </div>
      </section>
    </div>
  );
}
