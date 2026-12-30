"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveHomepageContentAction, type ActionState } from "@/app/admin/actions";
import type { HomepageContentSettings } from "@/lib/content/homepage-content";

export function HomepageContentSetting({ initial }: { initial: HomepageContentSettings }) {
  const router = useRouter();
  const [form, setForm] = useState<HomepageContentSettings>(initial);
  const [groupsText, setGroupsText] = useState(initial.audienceGroups.join("\n"));
  const [status, setStatus] = useState<ActionState | null>(null);
  const [pending, startTransition] = useTransition();

  const setField = <K extends Exclude<keyof HomepageContentSettings, "audienceGroups">>(
    key: K,
    value: HomepageContentSettings[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setStatus(null);
  };

  function handleSave() {
    const audienceGroups = groupsText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);

    if (audienceGroups.length === 0) {
      setStatus({ ok: false, message: "Keep at least one audience group." });
      return;
    }

    setStatus(null);
    startTransition(async () => {
      try {
        const res = await saveHomepageContentAction({
          ...form,
          audienceGroups
        });
        setStatus(res);
        if (res.ok) router.refresh();
      } catch (err) {
        setStatus({
          ok: false,
          message: err instanceof Error ? err.message : "Could not save Homepage Content."
        });
      }
    });
  }

  return (
    <section className="admin-panel" id="section-homepage-content">
      <div className="admin-panel-head">
        <h2>Homepage Content</h2>
        <button
          type="button"
          className="admin-mini-btn is-primary"
          onClick={handleSave}
          disabled={pending}
        >
          {pending ? "Saving…" : "Save Changes"}
        </button>
      </div>

      <p className="admin-muted">
        Manage headings, labels, and supporting copy for the Programmes, Audience, Safety, and Parent Information sections on the homepage.
      </p>

      <div className="admin-stack">
        <div className="admin-day-card">
          <h3>Explore Our Programmes</h3>
          <div className="admin-form-grid">
            <label>
              Section heading
              <input
                type="text"
                maxLength={160}
                value={form.programmesHeading}
                onChange={(e) => setField("programmesHeading", e.target.value)}
              />
            </label>
            <label>
              Illustrative note
              <input
                type="text"
                maxLength={240}
                value={form.illustrativeNote}
                onChange={(e) => setField("illustrativeNote", e.target.value)}
              />
            </label>
          </div>
        </div>

        <div className="admin-day-card">
          <h3>Audience Section</h3>
          <div className="admin-form-grid">
            <label>
              Section heading
              <input
                type="text"
                maxLength={160}
                value={form.audienceHeading}
                onChange={(e) => setField("audienceHeading", e.target.value)}
              />
            </label>
            <label>
              Closing text
              <input
                type="text"
                maxLength={300}
                value={form.audienceClosing}
                onChange={(e) => setField("audienceClosing", e.target.value)}
              />
            </label>
            <label className="admin-full">
              Audience groups (one per line)
              <textarea
                rows={5}
                value={groupsText}
                onChange={(e) => {
                  setGroupsText(e.target.value);
                  setStatus(null);
                }}
                style={{ resize: "vertical" }}
              />
            </label>
          </div>
        </div>

        <div className="admin-day-card">
          <h3>Safety Section</h3>
          <div className="admin-form-grid">
            <label className="admin-full">
              Section heading
              <input
                type="text"
                maxLength={160}
                value={form.safetyHeading}
                onChange={(e) => setField("safetyHeading", e.target.value)}
              />
            </label>
          </div>
        </div>

        <div className="admin-day-card">
          <h3>Parent Information Section</h3>
          <div className="admin-form-grid">
            <label>
              Section heading
              <input
                type="text"
                maxLength={160}
                value={form.parentHeading}
                onChange={(e) => setField("parentHeading", e.target.value)}
              />
            </label>
            <label>
              Example badge
              <input
                type="text"
                maxLength={60}
                value={form.parentExampleBadge}
                onChange={(e) => setField("parentExampleBadge", e.target.value)}
              />
            </label>
            <label>
              Report label
              <input
                type="text"
                maxLength={120}
                value={form.parentReportLabel}
                onChange={(e) => setField("parentReportLabel", e.target.value)}
              />
            </label>
            <label>
              Emergency label
              <input
                type="text"
                maxLength={120}
                value={form.parentEmergencyLabel}
                onChange={(e) => setField("parentEmergencyLabel", e.target.value)}
              />
            </label>
            <label>
              Channel title
              <input
                type="text"
                maxLength={120}
                value={form.parentChannelTitle}
                onChange={(e) => setField("parentChannelTitle", e.target.value)}
              />
            </label>
            <label>
              Photo label
              <input
                type="text"
                maxLength={120}
                value={form.parentPhotoLabel}
                onChange={(e) => setField("parentPhotoLabel", e.target.value)}
              />
            </label>
            <label className="admin-full">
              Example caption
              <textarea
                rows={2}
                maxLength={300}
                value={form.parentExampleCaption}
                onChange={(e) => setField("parentExampleCaption", e.target.value)}
                style={{ resize: "vertical" }}
              />
            </label>
          </div>
        </div>
      </div>

      {status && (
        <p className={status.ok ? "admin-success" : "admin-error"} role="status">
          {status.message}
        </p>
      )}
    </section>
  );
}
