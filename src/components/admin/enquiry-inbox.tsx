"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateEnquiryAction } from "@/app/admin/stage3-actions";

export type EnquiryInboxRow = {
  id: string;
  created_at: string;
  name: string;
  phone: string;
  enquirer_type: string;
  age_group: string;
  programme_id: string | null;
  destination_id: string | null;
  preferred_month: string | null;
  group_size: number | null;
  message: string;
  status: "new" | "contacted" | "closed" | "archived";
  notes: string;
};

export function EnquiryInbox({ rows }: { rows: EnquiryInboxRow[] }) {
  const router = useRouter();
  const [filter, setFilter] = useState<string>("all");
  const [notesMap, setNotesMap] = useState<Record<string, string>>(
    Object.fromEntries(rows.map((r) => [r.id, r.notes]))
  );
  const [statusMap, setStatusMap] = useState<Record<string, EnquiryInboxRow["status"]>>(
    Object.fromEntries(rows.map((r) => [r.id, r.status]))
  );
  const [feedback, setFeedback] = useState<string>("");
  const [pending, startTransition] = useTransition();

  const visible = filter === "all" ? rows : rows.filter((r) => r.status === filter);

  const saveRow = (id: string) => {
    startTransition(async () => {
      const res = await updateEnquiryAction({
        id,
        status: statusMap[id] ?? "new",
        notes: notesMap[id] ?? ""
      });
      setFeedback(res.message);
      router.refresh();
    });
  };

  return (
    <div className="admin-stack">
      <div className="admin-toolbar">
        <div className="admin-toolbar-actions" role="tablist" aria-label="Filter enquiries">
          {["all", "new", "contacted", "closed", "archived"].map((s) => (
            <button
              key={s}
              type="button"
              role="tab"
              aria-selected={filter === s}
              className={filter === s ? "admin-mini-btn is-primary" : "admin-mini-btn"}
              onClick={() => setFilter(s)}
            >
              {s[0].toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>
        <a
          href={`/api/admin/enquiries/export?status=${encodeURIComponent(filter)}`}
          className="admin-link-btn"
        >
          Export CSV
        </a>
      </div>

      {feedback && <p className="admin-success" role="status">{feedback}</p>}

      {visible.length === 0 ? (
        <section className="admin-empty-panel">
          <h2>No enquiries found</h2>
          <p>Enquiries sent with API mode enabled will appear here automatically.</p>
        </section>
      ) : (
        <div className="admin-days-list">
          {visible.map((row) => (
            <article key={row.id} className="admin-panel">
              <div className="admin-panel-head">
                <div>
                  <strong>{row.name}</strong>{" "}
                  <a href={`tel:${row.phone}`}>{row.phone}</a>
                  <p className="admin-muted">
                    {row.enquirer_type} · Age {row.age_group}
                    {row.destination_id ? ` · ${row.destination_id}` : ""}
                    {row.programme_id ? ` · ${row.programme_id}` : ""}
                    {row.preferred_month ? ` · ${row.preferred_month}` : ""}
                    {row.group_size ? ` · Group ${row.group_size}` : ""}
                  </p>
                </div>
                <span className={`admin-status-pill is-${row.status === "new" ? "draft" : row.status === "contacted" ? "published" : "archived"}`}>
                  {row.status}
                </span>
              </div>
              {row.message && <p>{row.message}</p>}
              <div className="admin-form-grid">
                <label>
                  Status
                  <select
                    value={statusMap[row.id] ?? row.status}
                    onChange={(e) =>
                      setStatusMap((m) => ({
                        ...m,
                        [row.id]: e.target.value as EnquiryInboxRow["status"]
                      }))
                    }
                  >
                    <option value="new">New</option>
                    <option value="contacted">Contacted</option>
                    <option value="closed">Closed</option>
                    <option value="archived">Archived</option>
                  </select>
                </label>
                <label>
                  Internal notes
                  <input
                    value={notesMap[row.id] ?? ""}
                    onChange={(e) => setNotesMap((m) => ({ ...m, [row.id]: e.target.value }))}
                  />
                </label>
              </div>
              <div className="admin-form-actions">
                <button type="button" className="admin-mini-btn is-primary" onClick={() => saveRow(row.id)} disabled={pending}>
                  Save update
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
