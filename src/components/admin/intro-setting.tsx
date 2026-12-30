"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveIntroSettingsAction, type ActionState } from "@/app/admin/actions";
import type { IntroSettings } from "@/lib/content/intro";

export function IntroSetting({ initial }: { initial: IntroSettings }) {
  const router = useRouter();
  const [welcomeHeading, setWelcomeHeading] = useState(initial.welcomeHeading);
  const [welcomeContent, setWelcomeContent] = useState(initial.welcomeContent);
  const [experienceHeading, setExperienceHeading] = useState(initial.experienceHeading);
  const [experienceContent, setExperienceContent] = useState(initial.experienceContent);
  const [status, setStatus] = useState<ActionState | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSave() {
    if (!welcomeHeading.trim()) {
      setStatus({ ok: false, message: "Welcome heading cannot be blank." });
      return;
    }
    if (!welcomeContent.trim()) {
      setStatus({ ok: false, message: "Welcome content cannot be blank." });
      return;
    }
    if (!experienceHeading.trim()) {
      setStatus({ ok: false, message: "Experience heading cannot be blank." });
      return;
    }
    if (!experienceContent.trim()) {
      setStatus({ ok: false, message: "Experience content cannot be blank." });
      return;
    }

    setStatus(null);
    startTransition(async () => {
      try {
        const res = await saveIntroSettingsAction({
          welcomeHeading: welcomeHeading.trim(),
          welcomeContent: welcomeContent.trim(),
          experienceHeading: experienceHeading.trim(),
          experienceContent: experienceContent.trim()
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
        Edit the Welcome section (left) and Experience card (right). Leave a blank line between paragraphs.
      </p>

      <div className="admin-form-grid">
        <div className="admin-stack">
          <label>
            Welcome heading
            <input
              type="text"
              maxLength={160}
              required
              aria-invalid={!welcomeHeading.trim()}
              value={welcomeHeading}
              onChange={(e) => {
                setWelcomeHeading(e.target.value);
                setStatus(null);
              }}
            />
          </label>
          <label>
            Welcome content
            <textarea
              rows={12}
              maxLength={6000}
              required
              aria-invalid={!welcomeContent.trim()}
              value={welcomeContent}
              onChange={(e) => {
                setWelcomeContent(e.target.value);
                setStatus(null);
              }}
              style={{ resize: "vertical" }}
            />
          </label>
        </div>

        <div className="admin-stack">
          <label>
            Experience card heading
            <input
              type="text"
              maxLength={160}
              required
              aria-invalid={!experienceHeading.trim()}
              value={experienceHeading}
              onChange={(e) => {
                setExperienceHeading(e.target.value);
                setStatus(null);
              }}
            />
          </label>
          <label>
            Experience card content
            <textarea
              rows={12}
              maxLength={3000}
              required
              aria-invalid={!experienceContent.trim()}
              value={experienceContent}
              onChange={(e) => {
                setExperienceContent(e.target.value);
                setStatus(null);
              }}
              style={{ resize: "vertical" }}
            />
          </label>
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
