"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  deleteCampAction,
  duplicateCampAction,
  toggleCampStatusAction
} from "@/lib/camps/actions";
import { formatRupees } from "@/lib/camps/schemas";

export type CampListRow = {
  id: string;
  name: string;
  slug: string;
  location: string;
  pricePaise: number | null;
  status: "draft" | "published" | "archived";
  isPlaceholder: boolean;
  hasPdf: boolean;
  categories: Array<{ id: string; name: string; slug: string; visible: boolean }>;
  canonicalCategorySlug: string | null;
};

export function CampsList({
  camps,
  allCategories,
  loadError
}: {
  camps: CampListRow[];
  allCategories: Array<{ id: string; name: string }>;
  loadError?: string;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [catFilter, setCatFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
    warning?: string;
  } | null>(null);
  const [pending, startTransition] = useTransition();

  const orphanPublished = camps.filter(
    (c) => c.status === "published" && !c.categories.some((cat) => cat.visible)
  );

  const filtered = camps.filter((c) => {
    const matchesQ =
      !query.trim() ||
      c.name.toLowerCase().includes(query.toLowerCase()) ||
      c.location.toLowerCase().includes(query.toLowerCase()) ||
      c.slug.toLowerCase().includes(query.toLowerCase());
    const matchesCat =
      catFilter === "all" ||
      (catFilter === "none" && c.categories.length === 0) ||
      c.categories.some((cat) => cat.id === catFilter);
    const matchesStatus = statusFilter === "all" || c.status === statusFilter;
    return matchesQ && matchesCat && matchesStatus;
  });

  function handleDuplicate(id: string) {
    setFeedback(null);
    startTransition(async () => {
      const res = await duplicateCampAction(id);
      setFeedback({ ok: res.ok, message: res.message });
      if (res.ok && res.id) router.push(`/admin/camps/${res.id}`);
      else router.refresh();
    });
  }

  function handleToggleStatus(camp: CampListRow) {
    const next = camp.status === "published" ? "draft" : "published";
    setFeedback(null);
    startTransition(async () => {
      const res = await toggleCampStatusAction(camp.id, next);
      setFeedback({ ok: res.ok, message: res.message, warning: res.warning });
      router.refresh();
    });
  }

  function handleDelete(camp: CampListRow) {
    if (!window.confirm(`Delete "${camp.name}"? Its itinerary PDF will also be removed.`)) {
      return;
    }
    setFeedback(null);
    startTransition(async () => {
      const res = await deleteCampAction(camp.id);
      setFeedback({ ok: res.ok, message: res.message });
      router.refresh();
    });
  }

  return (
    <div className="admin-stack">
      <div className="admin-toolbar">
        <div className="admin-toolbar-actions">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search camps…"
            className="camp-admin-search"
            aria-label="Search camps"
          />
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="camp-admin-select"
            aria-label="Filter by category"
          >
            <option value="all">All categories</option>
            <option value="none">No category</option>
            {allCategories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="camp-admin-select"
            aria-label="Filter by status"
          >
            <option value="all">All statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </select>
        </div>

        <Link href="/admin/camps/new" className="button admin-mini-btn is-primary">
          + New camp
        </Link>
      </div>

      {loadError && (
        <p className="admin-error" role="alert">
          Could not load camps from database: {loadError}
        </p>
      )}

      {orphanPublished.length > 0 && (
        <p className="admin-warning-box" role="alert">
          <strong>{orphanPublished.length}</strong> published camp
          {orphanPublished.length === 1 ? " has" : "s have"} no visible category and cannot be opened on the website:{" "}
          {orphanPublished.map((c) => c.name).join(", ")}. Edit and tick a visible category.
        </p>
      )}

      {feedback && (
        <p className={feedback.ok ? "admin-success" : "admin-error"} role="status">
          {feedback.message}
        </p>
      )}
      {feedback?.warning && (
        <p className="admin-warning-box" role="alert">
          {feedback.warning}
        </p>
      )}

      {filtered.length === 0 ? (
        <div className="admin-empty-panel">
          <h2>No camps found</h2>
          <p>Try clearing your filters or create your first camp.</p>
        </div>
      ) : (
        <div className="admin-table-list">
          {filtered.map((camp) => {
            const isOrphan =
              camp.status === "published" && !camp.categories.some((c) => c.visible);
            return (
              <div key={camp.id} className="admin-list-row">
                <div className="admin-list-main">
                  <div className="camp-admin-title-row">
                    <strong>{camp.name}</strong>
                    <span className={`admin-status-pill is-${camp.status}`}>
                      {camp.status}
                    </span>
                    {camp.isPlaceholder && (
                      <span className="admin-status-pill is-draft">Placeholder</span>
                    )}
                    {isOrphan && (
                      <span className="admin-status-pill is-draft">No visible category</span>
                    )}
                  </div>
                  <span className="admin-muted">
                    {camp.location || "No location"}
                    {camp.pricePaise !== null ? ` · ${formatRupees(camp.pricePaise)}` : ""}
                    {camp.hasPdf ? " · PDF attached" : ""}
                  </span>
                  <span className="admin-muted">
                    Categories:{" "}
                    {camp.categories.length > 0
                      ? camp.categories
                          .map((c) => (c.visible ? c.name : `${c.name} (hidden)`))
                          .join(", ")
                      : "None"}
                  </span>
                </div>

                <div className="admin-list-actions">
                  <Link href={`/admin/camps/${camp.id}`} className="admin-mini-btn is-primary">
                    Edit
                  </Link>
                  <Link
                    href={`/admin/preview/camps/${camp.id}`}
                    target="_blank"
                    className="admin-mini-btn"
                  >
                    Preview
                  </Link>
                  {camp.status === "published" && camp.canonicalCategorySlug && (
                    <Link
                      href={`/camps/${camp.canonicalCategorySlug}/${camp.slug}`}
                      target="_blank"
                      className="admin-mini-btn"
                    >
                      Live
                    </Link>
                  )}
                  <button
                    type="button"
                    className="admin-mini-btn"
                    onClick={() => handleToggleStatus(camp)}
                    disabled={pending}
                  >
                    {camp.status === "published" ? "Unpublish" : "Publish"}
                  </button>
                  <button
                    type="button"
                    className="admin-mini-btn"
                    onClick={() => handleDuplicate(camp.id)}
                    disabled={pending}
                  >
                    Duplicate
                  </button>
                  <button
                    type="button"
                    className="admin-mini-btn is-danger"
                    onClick={() => handleDelete(camp)}
                    disabled={pending}
                  >
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
