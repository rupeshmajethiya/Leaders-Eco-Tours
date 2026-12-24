"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveWhyChooseAction, type ActionState } from "@/app/admin/actions";
import type { WhyChooseSettings } from "@/lib/content/why-choose";

export function WhyChooseSetting({ initial }: { initial: WhyChooseSettings }) {
  const router = useRouter();
  const [heading, setHeading] = useState(initial.heading);
  const [items, setItems] = useState<WhyChooseSettings["items"]>([...initial.items] as WhyChooseSettings["items"]);
  const [status, setStatus] = useState<ActionState | null>(null);
  const [pending, startTransition] = useTransition();

  const updateItem = (idx: 0 | 1 | 2 | 3, value: string) => {
    setItems((prev) => {
      const next = [...prev] as WhyChooseSettings["items"];
      next[idx] = value;
      return next;
    });
    setStatus(null);
  };

  function handleSave() {
    if (!heading.trim()) {
      setStatus({ ok: false, message: "Section heading cannot be blank." });
      return;
    }
    for (let i = 0; i < 4; i += 1) {
      if (!items[i].trim()) {
        setStatus({ ok: false, message: `Point 0${i + 1} cannot be blank.` });
        return;
      }
    }

    setStatus(null);
    startTransition(async () => {
      try {
        const res = await saveWhyChooseAction({
          heading: heading.trim(),
          items: items.map((v) => v.trim()) as WhyChooseSettings["items"]
        });
        setStatus(res);
        if (res.ok) router.refresh();
      } catch (err) {
        setStatus({
          ok: false,
          message: err instanceof Error ? err.message : "Could not save Why Choose Us section."
        });
      }
    });
  }

  return (
    <section className="admin-panel" id="section-why-choose">
      <div className="admin-panel-head">
        <h2>Why Choose Us Section</h2>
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
        Edit the homepage &ldquo;Why Choose Leaders Eco Tours?&rdquo; heading and its four numbered points. Numbers 01–04 are added automatically on the website.
      </p>

      <div className="admin-form-grid">
        <label className="admin-full">
          Section heading
          <input
            type="text"
            maxLength={120}
            required
            aria-invalid={!heading.trim()}
            value={heading}
            onChange={(e) => {
              setHeading(e.target.value);
              setStatus(null);
            }}
          />
        </label>

        {([0, 1, 2, 3] as const).map((idx) => (
          <label key={idx}>
            Point 0{idx + 1} – Heading / text
            <input
              type="text"
              maxLength={200}
              required
              aria-invalid={!items[idx].trim()}
              value={items[idx]}
              onChange={(e) => updateItem(idx, e.target.value)}
            />
          </label>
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
