"use client";
import { useActionState, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  saveProgrammeAction,
  softDeleteProgrammeAction,
  type ActionState
} from "@/app/admin/actions";
import type { MediaOption } from "./destination-editor";
import { FormattedTextarea } from "./formatted-textarea";

export type ProgRow = {
  id: string;
  slug: string;
  name: string;
  description: string;
  cover_media_id: string | null;
  sort_order: number;
  status: "draft" | "published" | "archived";
};

const init: ActionState = { ok: false, message: "" };

export function ProgrammesManager({
  programmes,
  media
}: {
  programmes: ProgRow[];
  media: MediaOption[];
}) {
  const router = useRouter();
  const [editing, setEditing] = useState<ProgRow | null>(null);
  const [showNew, setShowNew] = useState(false);
  const [newCoverMediaId, setNewCoverMediaId] = useState("");
  const [state, formAction, pending] = useActionState(saveProgrammeAction, init);
  const [delPending, startDel] = useTransition();

  const handleDelete = (prog: ProgRow) => {
    if (!window.confirm(`Archive "${prog.name}"?`)) return;
    startDel(async () => {
      await softDeleteProgrammeAction(prog.id);
      if (editing?.id === prog.id) setEditing(null);
      router.refresh();
    });
  };

  const active = showNew
    ? { id: "", slug: "", name: "", description: "", cover_media_id: newCoverMediaId || null, sort_order: programmes.length, status: "draft" as const }
    : editing;

  return (
    <div className="admin-stack">
      <div className="admin-toolbar">
        <span className="admin-muted">{programmes.length} programmes</span>
        <button
          type="button"
          className="button"
          onClick={() => {
            setEditing(null);
            setNewCoverMediaId("");
            setShowNew(true);
          }}
        >
          + Add programme
        </button>
      </div>

      {active && (
        <form
          key={active.id || "new"}
          action={async (fd) => {
            await formAction(fd);
            router.refresh();
          }}
          className="admin-panel"
        >
          <div className="admin-panel-head">
            <h2>{active.id ? `Edit ${active.name}` : "New programme"}</h2>
            <div className="admin-toolbar-actions">
              <button type="submit" className="admin-mini-btn is-primary" disabled={pending}>
                {pending ? "Saving…" : "Save programme"}
              </button>
              <button
                type="button"
                className="admin-mini-btn"
                onClick={() => {
                  setEditing(null);
                  setShowNew(false);
                }}
              >
                Close
              </button>
            </div>
          </div>
          {active.id && <input type="hidden" name="id" value={active.id} />}
          <div className="admin-form-grid">
            <label>
              Name
              <input name="name" defaultValue={active.name} required maxLength={120} />
            </label>
            <label>
              URL slug
              <input name="slug" defaultValue={active.slug} required pattern="[a-z0-9]+(-[a-z0-9]+)*" />
            </label>
            <label>
              Display order
              <input name="sort_order" type="number" min={0} defaultValue={active.sort_order} />
            </label>
            <label>
              Status
              <select name="status" defaultValue={active.status}>
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
              </select>
            </label>
            <label className="admin-full">
              Cover photo
              <select
                name="cover_media_id"
                value={active.cover_media_id ?? ""}
                onChange={(event) => {
                  const value = event.target.value || null;
                  if (showNew) setNewCoverMediaId(value ?? "");
                  else setEditing((current) => current ? { ...current, cover_media_id: value } : current);
                }}
              >
                <option value="">None (terrain placeholder)</option>
                {media.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.alt} {!m.consent_confirmed ? "(consent pending)" : ""}
                  </option>
                ))}
              </select>
            </label>
            <div className="admin-full admin-field-block">
              <span className="admin-field-label">Description</span>
              <FormattedTextarea
                key={active.id || "new-desc"}
                name="description"
                initialValue={active.description}
                rows={4}
                maxLength={1000}
                placeholder="Write a clear description. Highlight key words in bold and add emojis."
              />
            </div>
          </div>
          {state.message && (
            <p className={state.ok ? "admin-success" : "admin-error"} role="status">
              {state.message}
            </p>
          )}
          <div className="admin-form-actions">
            <button type="submit" className="button" disabled={pending}>
              {pending ? "Saving…" : "Save programme"}
            </button>
          </div>
        </form>
      )}

      <div className="admin-table-list">
        {programmes.map((p) => (
          <div key={p.id} className="admin-list-row">
            <div className="admin-list-main">
              <strong>{p.name}</strong>
              <span className="admin-muted">
                /{p.slug} · Order {p.sort_order}
              </span>
            </div>
            <div className="admin-list-actions">
              <span className={`admin-status-pill is-${p.status}`}>{p.status}</span>
              <button
                type="button"
                className="admin-mini-btn"
                onClick={() => {
                  setShowNew(false);
                  setEditing(p);
                }}
              >
                Edit
              </button>
              <button
                type="button"
                className="admin-mini-btn is-danger"
                onClick={() => handleDelete(p)}
                disabled={delPending}
              >
                Archive
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
