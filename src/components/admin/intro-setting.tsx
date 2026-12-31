"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveIntroSettingsAction, type ActionState } from "@/app/admin/actions";
import {
  getIntroSections,
  type IntroSectionItem,
  type IntroSettings
} from "@/lib/content/intro";

export function IntroSetting({ initial }: { initial: IntroSettings }) {
  const router = useRouter();
  const [sections, setSections] = useState<IntroSectionItem[]>(() =>
    getIntroSections(initial)
  );
  const [status, setStatus] = useState<ActionState | null>(null);
  const [pending, startTransition] = useTransition();

  function updateSection(index: number, patch: Partial<IntroSectionItem>) {
    setSections((prev) =>
      prev.map((item, i) => (i === index ? { ...item, ...patch } : item))
    );
    setStatus(null);
  }

  function addSection() {
    setSections((prev) => [...prev, { heading: "", content: "" }]);
    setStatus(null);
  }

  function removeSection(index: number) {
    setSections((prev) => (prev.length <= 1 ? prev : prev.filter((_, i) => i !== index)));
    setStatus(null);
  }

  function moveSection(index: number, direction: -1 | 1) {
    const target = index + direction;
    setSections((prev) => {
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
    setStatus(null);
  }

  function handleSave() {
    const cleaned = sections.map((s) => ({
      heading: s.heading.trim(),
      content: s.content.trim()
    }));

    for (let i = 0; i < cleaned.length; i++) {
      if (!cleaned[i].heading) {
        setStatus({ ok: false, message: `Section ${i + 1} heading cannot be blank.` });
        return;
      }
      if (!cleaned[i].content) {
        setStatus({ ok: false, message: `Section ${i + 1} content cannot be blank.` });
        return;
      }
    }

    const first = cleaned[0];
    const second = cleaned[1] ?? cleaned[0];

    setStatus(null);
    startTransition(async () => {
      try {
        const res = await saveIntroSettingsAction({
          welcomeHeading: first.heading,
          welcomeContent: first.content,
          experienceHeading: second.heading,
          experienceContent: second.content.slice(0, 3000),
          sections: cleaned
        });
        setStatus(res);
        if (res.ok) router.refresh();
      } catch (err) {
        setStatus({
          ok: false,
          message: err instanceof Error ? err.message : "Could not save Welcome Section."
        });
      }
    });
  }

  return (
    <section className="admin-panel" id="section-welcome">
      <div className="admin-panel-head">
        <h2>Homepage Welcome Section</h2>
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          <button
            type="button"
            className="admin-mini-btn"
            onClick={addSection}
            disabled={pending}
          >
            + Add Another Section
          </button>
          <button
            type="button"
            className="admin-mini-btn is-primary"
            onClick={handleSave}
            disabled={pending}
          >
            {pending ? "Saving…" : "Save Changes"}
          </button>
        </div>
      </div>

      <p className="admin-muted">
        Manage columns displayed side by side in the Homepage Welcome Section. Leave a blank line between paragraphs.
      </p>

      <div className="admin-stack" style={{ gap: "1rem" }}>
        {sections.map((section, idx) => (
          <div
            key={`welcome-sec-${idx}`}
            style={{
              border: "1px solid rgba(27, 69, 53, 0.16)",
              borderRadius: "0.5rem",
              padding: "1rem",
              background: "#fafcfb"
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "0.5rem",
                marginBottom: "0.75rem",
                flexWrap: "wrap"
              }}
            >
              <strong>Column {idx + 1}</strong>
              <div style={{ display: "flex", gap: "0.35rem" }}>
                <button
                  type="button"
                  className="admin-mini-btn"
                  aria-label={`Move column ${idx + 1} up`}
                  onClick={() => moveSection(idx, -1)}
                  disabled={idx === 0 || pending}
                >
                  ↑
                </button>
                <button
                  type="button"
                  className="admin-mini-btn"
                  aria-label={`Move column ${idx + 1} down`}
                  onClick={() => moveSection(idx, 1)}
                  disabled={idx === sections.length - 1 || pending}
                >
                  ↓
                </button>
                <button
                  type="button"
                  className="admin-mini-btn is-danger"
                  aria-label={`Delete column ${idx + 1}`}
                  onClick={() => removeSection(idx)}
                  disabled={sections.length <= 1 || pending}
                >
                  Delete
                </button>
              </div>
            </div>

            <div className="admin-stack">
              <label style={{ display: "flex", flexDirection: "column", gap: "0.35rem", width: "100%" }}>
                Section heading
                <input
                  type="text"
                  maxLength={160}
                  required
                  aria-invalid={!section.heading.trim()}
                  value={section.heading}
                  onChange={(e) => updateSection(idx, { heading: e.target.value })}
                />
              </label>
              <label style={{ display: "flex", flexDirection: "column", gap: "0.35rem", width: "100%" }}>
                Section content
                <textarea
                  rows={10}
                  maxLength={6000}
                  required
                  aria-invalid={!section.content.trim()}
                  value={section.content}
                  onChange={(e) => updateSection(idx, { content: e.target.value })}
                  style={{ width: "100%", minHeight: "200px", resize: "vertical" }}
                />
              </label>
            </div>
          </div>
        ))}
      </div>

      {status && (
        <p className={status.ok ? "admin-success" : "admin-error"} role="status">
          {status.message}
        </p>
      )}
    </section>
  );
}
