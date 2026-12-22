"use client";
import Link from "next/link";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { reorderDestinationAction } from "@/app/admin/actions";

type Row = {
  id: string;
  slug: string;
  name: string;
  state: string;
  region: string;
  sort_order: number;
  status: "draft" | "published" | "archived";
};

export function DestinationsList({ rows }: { rows: Row[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const move = (id: string, dir: "up" | "down") => {
    startTransition(async () => {
      await reorderDestinationAction(id, dir);
      router.refresh();
    });
  };

  return (
    <div className="admin-stack">
      <div className="admin-toolbar">
        <span className="admin-muted">{rows.length} destinations (north → south)</span>
        <Link href="/admin/destinations/new" className="button">
          + New destination
        </Link>
      </div>

      <div className="admin-table-list">
        {rows.map((row, idx) => (
          <div key={row.id} className="admin-list-row">
            <div className="admin-list-main">
              <strong>{row.name}</strong>
              <span className="admin-muted">
                {row.state} · {row.region} · /destinations/{row.slug}
              </span>
            </div>
            <div className="admin-list-actions">
              <span className={`admin-status-pill is-${row.status}`}>{row.status}</span>
              <button
                type="button"
                className="admin-mini-btn"
                aria-label={`Move ${row.name} up`}
                onClick={() => move(row.id, "up")}
                disabled={pending || idx === 0}
              >
                ↑
              </button>
              <button
                type="button"
                className="admin-mini-btn"
                aria-label={`Move ${row.name} down`}
                onClick={() => move(row.id, "down")}
                disabled={pending || idx === rows.length - 1}
              >
                ↓
              </button>
              <Link href={`/admin/preview/destinations/${row.id}`} className="admin-mini-btn" target="_blank">
                Preview
              </Link>
              <Link href={`/admin/destinations/${row.id}`} className="admin-mini-btn is-primary">
                Edit
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
