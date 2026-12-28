"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { archiveDepartureAction, saveDepartureAction } from "@/app/admin/stage4-actions";
import type { ActionState } from "@/app/admin/actions";

export type DepartureRow = {
  id: string;
  camp_id?: string | null;
  destination_id: string | null;
  programme_id: string | null;
  start_date: string;
  end_date: string;
  price_paise: number;
  capacity: number;
  seats_held: number;
  seats_booked: number;
  age_group: string;
  booking_open: boolean;
  status: "draft" | "published" | "archived";
};

export type DepartureCampOption = {
  id: string;
  name: string;
  slug: string;
  status: "draft" | "published" | "archived";
};

export function DeparturesManager({
  rows,
  camps,
  destinations,
  programmes
}: {
  rows: DepartureRow[];
  camps: DepartureCampOption[];
  destinations: Array<{ id: string; name: string }>;
  programmes: Array<{ id: string; name: string }>;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState<Partial<DepartureRow> | null>(null);
  const [priceRupees, setPriceRupees] = useState("");
  const [campFilter, setCampFilter] = useState<string>("all");
  const [msg, setMsg] = useState<ActionState | null>(null);
  const [pending, startTransition] = useTransition();

  const openEditor = (row?: DepartureRow) => {
    if (row) {
      setEditing(row);
      setPriceRupees(String(row.price_paise / 100));
    } else {
      setEditing({
        camp_id: camps[0]?.id ?? null,
        destination_id: null,
        programme_id: null,
        start_date: "",
        end_date: "",
        capacity: 30,
        age_group: "",
        booking_open: false,
        status: "draft"
      });
      setPriceRupees("");
    }
    setMsg(null);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    startTransition(async () => {
      const res = await saveDepartureAction({
        id: editing.id,
        camp_id: editing.camp_id || null,
        destination_id: editing.destination_id || null,
        programme_id: editing.programme_id || null,
        start_date: editing.start_date,
        end_date: editing.end_date,
        price_rupees: Number(priceRupees),
        capacity: Number(editing.capacity),
        age_group: editing.age_group ?? "",
        booking_open: Boolean(editing.booking_open),
        status: editing.status ?? "draft"
      });
      setMsg(res);
      if (res.ok) {
        setEditing(null);
        router.refresh();
      }
    });
  };

  const handleArchive = (id: string) => {
    if (!window.confirm("Archive this departure and close bookings?")) return;
    startTransition(async () => {
      const res = await archiveDepartureAction(id);
      setMsg(res);
      router.refresh();
    });
  };

  const getRowLabel = (r: DepartureRow) => {
    if (r.camp_id) {
      const camp = camps.find((c) => c.id === r.camp_id);
      return camp ? camp.name : r.camp_id;
    }
    if (r.destination_id) {
      return destinations.find((d) => d.id === r.destination_id)?.name ?? r.destination_id;
    }
    return "Unassigned";
  };

  const filteredRows =
    campFilter === "all"
      ? rows
      : campFilter === "legacy"
      ? rows.filter((r) => !r.camp_id && Boolean(r.destination_id))
      : rows.filter((r) => r.camp_id === campFilter);

  return (
    <div className="admin-stack">
      <div className="admin-toolbar">
        <div style={{ display: "flex", gap: "0.75rem", alignItems: "center", flexWrap: "wrap" }}>
          <span className="admin-muted">{filteredRows.length} departures (owner only)</span>
          <select
            aria-label="Filter departures by camp"
            value={campFilter}
            onChange={(e) => setCampFilter(e.target.value)}
          >
            <option value="all">All camps</option>
            {camps.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.status === "published" ? "Published" : "Draft"})
              </option>
            ))}
            {rows.some((r) => !r.camp_id && r.destination_id) && (
              <option value="legacy">Legacy destinations</option>
            )}
          </select>
        </div>
        <button type="button" className="button" onClick={() => openEditor()}>
          + New departure
        </button>
      </div>

      {msg && <p className={msg.ok ? "admin-success" : "admin-error"} role="status">{msg.message}</p>}

      {editing && (
        <form onSubmit={handleSave} className="admin-panel">
          <div className="admin-panel-head">
            <h2>{editing.id ? "Edit departure" : "New departure"}</h2>
            <button type="button" className="admin-mini-btn" onClick={() => setEditing(null)}>Close</button>
          </div>
          <div className="admin-form-grid">
            <label>
              Camp
              <select
                value={editing.camp_id ?? ""}
                onChange={(e) => setEditing({ ...editing, camp_id: e.target.value || null })}
                required={!editing.destination_id}
              >
                <option value="">Select a camp…</option>
                {camps.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.status === "published" ? "Published" : "Draft"})
                  </option>
                ))}
              </select>
            </label>
            {editing.destination_id && destinations.length > 0 && (
              <label>
                Legacy destination
                <select
                  value={editing.destination_id ?? ""}
                  onChange={(e) => setEditing({ ...editing, destination_id: e.target.value || null })}
                >
                  <option value="">None</option>
                  {destinations.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </label>
            )}
            {programmes.length > 0 && (
              <label>
                Programme (optional)
                <select value={editing.programme_id ?? ""} onChange={(e) => setEditing({ ...editing, programme_id: e.target.value || null })}>
                  <option value="">Any / none</option>
                  {programmes.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </label>
            )}
            <label>
              Start date
              <input type="date" value={editing.start_date ?? ""} onChange={(e) => setEditing({ ...editing, start_date: e.target.value })} required />
            </label>
            <label>
              End date
              <input type="date" value={editing.end_date ?? ""} onChange={(e) => setEditing({ ...editing, end_date: e.target.value })} required />
            </label>
            <label>
              Price per seat (₹)
              <input type="number" step="1" min="0" value={priceRupees} onChange={(e) => setPriceRupees(e.target.value)} required />
            </label>
            <label>
              Capacity (total seats)
              <input type="number" min="1" value={editing.capacity ?? 1} onChange={(e) => setEditing({ ...editing, capacity: Number(e.target.value) })} required />
            </label>
            <label>
              Age group (optional)
              <input value={editing.age_group ?? ""} onChange={(e) => setEditing({ ...editing, age_group: e.target.value })} placeholder="e.g. 11-13" />
            </label>
            <label>
              Status
              <select value={editing.status ?? "draft"} onChange={(e) => setEditing({ ...editing, status: e.target.value as DepartureRow["status"] })}>
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
              </select>
            </label>
          </div>
          <div className="admin-checks">
            <label>
              <input type="checkbox" checked={Boolean(editing.booking_open)} onChange={(e) => setEditing({ ...editing, booking_open: e.target.checked })} />
              <span>Booking open</span>
            </label>
          </div>
          <div className="admin-form-actions">
            <button type="submit" className="button" disabled={pending}>{pending ? "Saving…" : "Save departure"}</button>
          </div>
        </form>
      )}

      <div className="admin-table-list">
        {filteredRows.map((r) => (
          <div key={r.id} className="admin-list-row">
            <div className="admin-list-main">
              <strong>
                {getRowLabel(r)} · {r.start_date} → {r.end_date}
              </strong>
              <span className="admin-muted">
                ₹{(r.price_paise / 100).toLocaleString("en-IN")} · Booked {r.seats_booked} / Held {r.seats_held} / Cap {r.capacity}
                {r.booking_open ? " · Open" : " · Closed"}
              </span>
            </div>
            <div className="admin-list-actions">
              <span className={`admin-status-pill is-${r.status}`}>{r.status}</span>
              <Link href={`/book/${r.id}`} className="admin-mini-btn" target="_blank">Booking link</Link>
              <button type="button" className="admin-mini-btn is-primary" onClick={() => openEditor(r)}>Edit</button>
              <button type="button" className="admin-mini-btn is-danger" onClick={() => handleArchive(r.id)} disabled={pending}>Archive</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
