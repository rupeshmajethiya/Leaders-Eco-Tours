"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateVolunteerApplicationAction } from "@/app/admin/stage3-actions";
import {
  VOLUNTEER_STATUSES,
  VOLUNTEER_STATUS_LABELS,
  type VolunteerStatus
} from "@/lib/volunteers/schema";

export type VolunteerInboxRow = {
  id: string;
  created_at: string;
  full_name: string;
  age: number;
  phone: string;
  email: string;
  city: string;
  experience: string;
  areas_of_interest: string[];
  motivation: string;
  privacy_consent: boolean;
  privacy_consent_at: string | null;
  privacy_consent_version: string | null;
  guardian_consent: boolean;
  guardian_consent_at: string | null;
  guardian_consent_version: string | null;
  guardian_name: string;
  guardian_relationship: string;
  guardian_phone: string;
  status: VolunteerStatus;
  notes: string;
};

export function VolunteerInbox({ rows }: { rows: VolunteerInboxRow[] }) {
  const router = useRouter();
  const [filter, setFilter] = useState<string>("all");
  const [notesMap, setNotesMap] = useState<Record<string, string>>(
    Object.fromEntries(rows.map((r) => [r.id, r.notes ?? ""]))
  );
  const [statusMap, setStatusMap] = useState<Record<string, VolunteerStatus>>(
    Object.fromEntries(rows.map((r) => [r.id, r.status]))
  );
  const [feedback, setFeedback] = useState<string>("");
  const [pending, startTransition] = useTransition();

  const visible = filter === "all" ? rows : rows.filter((r) => r.status === filter);

  const countFor = (s: string) =>
    s === "all" ? rows.length : rows.filter((r) => r.status === s).length;

  const saveRow = (id: string) => {
    startTransition(async () => {
      const res = await updateVolunteerApplicationAction({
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
        <div className="admin-toolbar-actions" role="tablist" aria-label="Filter volunteer applications">
          {["all", ...VOLUNTEER_STATUSES].map((s) => (
            <button
              key={s}
              type="button"
              role="tab"
              aria-selected={filter === s}
              className={filter === s ? "admin-mini-btn is-primary" : "admin-mini-btn"}
              onClick={() => setFilter(s)}
            >
              {s === "all" ? "All" : VOLUNTEER_STATUS_LABELS[s as VolunteerStatus]} ({countFor(s)})
            </button>
          ))}
        </div>
        <a
          href={`/api/admin/volunteers/export?status=${encodeURIComponent(filter)}`}
          className="admin-link-btn"
        >
          Export CSV
        </a>
      </div>

      {feedback && (
        <p className="admin-success" role="status">
          {feedback}
        </p>
      )}

      {visible.length === 0 ? (
        <section className="admin-empty-panel">
          <h2>No volunteer applications found</h2>
          <p>Applications submitted on /volunteer-with-us will appear here automatically.</p>
        </section>
      ) : (
        <div className="admin-days-list">
          {visible.map((row) => (
            <article key={row.id} className="admin-panel">
              <div className="admin-panel-head">
                <div>
                  <strong>{row.full_name}</strong> · Age {row.age} · {row.city}
                  <p className="admin-muted">
                    <a href={`tel:${row.phone}`}>{row.phone}</a> ·{" "}
                    <a href={`mailto:${row.email}`}>{row.email}</a>
                    {row.created_at
                      ? ` · ${new Date(row.created_at).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric"
                        })}`
                      : ""}
                  </p>
                </div>
                <span
                  className={`admin-status-pill is-${
                    row.status === "new"
                      ? "draft"
                      : row.status === "shortlisted"
                        ? "published"
                        : "archived"
                  }`}
                >
                  {VOLUNTEER_STATUS_LABELS[row.status] ?? row.status}
                </span>
              </div>

              {Array.isArray(row.areas_of_interest) && row.areas_of_interest.length > 0 && (
                <p>
                  <strong>Areas of interest:</strong> {row.areas_of_interest.join(", ")}
                </p>
              )}
              {row.experience && (
                <p>
                  <strong>Experience:</strong> {row.experience}
                </p>
              )}
              {row.motivation && (
                <p>
                  <strong>Why volunteer:</strong> {row.motivation}
                </p>
              )}

              <p className="admin-muted">
                Privacy consent: {row.privacy_consent ? "Accepted" : "Missing"}
                {row.privacy_consent_version ? ` (v${row.privacy_consent_version})` : ""}
                {row.privacy_consent_at
                  ? ` on ${new Date(row.privacy_consent_at).toLocaleString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit"
                    })}`
                  : ""}
                {row.age < 18 && (
                  <>
                    {" "}
                    · <strong>Under 18 — Guardian consent:</strong>{" "}
                    {row.guardian_consent ? "Accepted" : "Missing"}
                    {row.guardian_consent_version ? ` (v${row.guardian_consent_version})` : ""}
                    {row.guardian_consent_at
                      ? ` on ${new Date(row.guardian_consent_at).toLocaleString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit"
                        })}`
                      : ""}{" "}
                    ({row.guardian_name}, {row.guardian_relationship},{" "}
                    <a href={`tel:${row.guardian_phone}`}>{row.guardian_phone}</a>)
                  </>
                )}
              </p>

              <div className="admin-form-grid">
                <label>
                  Status
                  <select
                    value={statusMap[row.id] ?? row.status}
                    onChange={(e) =>
                      setStatusMap((m) => ({
                        ...m,
                        [row.id]: e.target.value as VolunteerStatus
                      }))
                    }
                  >
                    {VOLUNTEER_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {VOLUNTEER_STATUS_LABELS[s]}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Internal notes
                  <input
                    value={notesMap[row.id] ?? ""}
                    onChange={(e) =>
                      setNotesMap((m) => ({ ...m, [row.id]: e.target.value }))
                    }
                  />
                </label>
              </div>
              <div className="admin-form-actions">
                <button
                  type="button"
                  className="admin-mini-btn is-primary"
                  onClick={() => saveRow(row.id)}
                  disabled={pending}
                >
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
