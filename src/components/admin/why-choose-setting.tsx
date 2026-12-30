"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveWhyChooseAction, type ActionState } from "@/app/admin/actions";
import type { WhyChooseItem, WhyChooseSettings } from "@/lib/content/why-choose";

export function WhyChooseSetting({ initial }: { initial: WhyChooseSettings }) {
  const router = useRouter();
  const [heading, setHeading] = useState(initial.heading);
  const [items, setItems] = useState<WhyChooseItem[]>(
    initial.items.map((item) => ({ ...item }))
  );
  const [status, setStatus] = useState<ActionState | null>(null);
  const [pending, startTransition] = useTransition();

  const updateItem = (idx: number, patch: Partial<WhyChooseItem>) => {
    setItems((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, ...patch } : item))
    );
    setStatus(null);
  };

  const addPoint = () => {
    const newItem: WhyChooseItem = {
      id: `why-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      title: "",
      description: ""
    };
    setItems((prev) => [...prev, newItem]);
    setStatus(null);
  };

  const removePoint = (idx: number) => {
    const target = items[idx];
    if (!target) return;
    const label = target.title.trim() || `Point ${String(idx + 1).padStart(2, "0")}`;
    if (!window.confirm(`Delete "${label}"? Remaining points will be renumbered automatically.`)) {
      return;
    }
    setItems((prev) => prev.filter((_, i) => i !== idx));
    setStatus({
      ok: true,
      message: `Removed "${label}". Click Save Changes to update the live website.`
    });
  };

  const movePoint = (fromIdx: number, toIdx: number) => {
    if (toIdx < 0 || toIdx >= items.length || fromIdx === toIdx) return;
    setItems((prev) => {
      const next = [...prev];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return next;
    });
    setStatus(null);
  };

  function handleSave() {
    if (!heading.trim()) {
      setStatus({ ok: false, message: "Section heading cannot be blank." });
      return;
    }
    if (items.length === 0) {
      setStatus({ ok: false, message: "Add at least one point before saving." });
      return;
    }
    for (let i = 0; i < items.length; i += 1) {
      if (!items[i].title.trim()) {
        setStatus({
          ok: false,
          message: `Point ${String(i + 1).padStart(2, "0")} heading / title cannot be blank.`
        });
        return;
      }
    }

    setStatus(null);
    startTransition(async () => {
      try {
        const res = await saveWhyChooseAction({
          heading: heading.trim(),
          items: items.map((item) => ({
            id: item.id,
            title: item.title.trim(),
            description: item.description.trim()
          }))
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
        Add as many points as you need. Reorder with the arrow buttons or delete any point. Changes appear in a responsive 3-column grid on desktop (2 columns on tablet, 1 column on mobile) on the homepage.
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
      </div>

      <div className="admin-days-list">
        {items.map((item, idx) => {
          const num = String(idx + 1).padStart(2, "0");
          return (
            <div key={item.id} className="admin-day-card">
              <div className="admin-nav-item-head">
                <span className="admin-nav-order">Point {num}</span>
                <div className="admin-nav-item-actions">
                  <button
                    type="button"
                    className="admin-mini-btn"
                    aria-label={`Move Point ${num} up`}
                    onClick={() => movePoint(idx, idx - 1)}
                    disabled={idx === 0 || pending}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className="admin-mini-btn"
                    aria-label={`Move Point ${num} down`}
                    onClick={() => movePoint(idx, idx + 1)}
                    disabled={idx === items.length - 1 || pending}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    className="admin-mini-btn is-danger"
                    aria-label={`Delete Point ${num}`}
                    onClick={() => removePoint(idx)}
                    disabled={pending}
                  >
                    Delete
                  </button>
                </div>
              </div>

              <div className="admin-form-grid">
                <label className="admin-full">
                  Heading / title
                  <input
                    type="text"
                    maxLength={200}
                    required
                    aria-invalid={!item.title.trim()}
                    placeholder="e.g. More than 20 years of experience"
                    value={item.title}
                    onChange={(e) => updateItem(idx, { title: e.target.value })}
                  />
                </label>
                <label className="admin-full">
                  Short description (optional)
                  <textarea
                    rows={2}
                    maxLength={500}
                    placeholder="Add a brief supporting line (optional)"
                    value={item.description}
                    onChange={(e) => updateItem(idx, { description: e.target.value })}
                    style={{ resize: "vertical" }}
                  />
                </label>
              </div>
            </div>
          );
        })}
      </div>

      <div className="admin-form-actions">
        <button
          type="button"
          className="admin-link-btn"
          onClick={addPoint}
          disabled={pending}
        >
          + Add New Point
        </button>
      </div>

      {status && (
        <p className={status.ok ? "admin-success" : "admin-error"} role="status">
          {status.message}
        </p>
      )}
    </section>
  );
}
