"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  deleteCategoryAction,
  reorderCategoryAction,
  toggleCategoryVisibilityAction
} from "@/lib/camps/actions";

export type CategoryListRow = {
  id: string;
  name: string;
  slug: string;
  visible: boolean;
  sortOrder: number;
  campCount: number;
};

export function CategoriesList({ categories }: { categories: CategoryListRow[] }) {
  const router = useRouter();
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
    warning?: string;
  } | null>(null);
  const [pending, startTransition] = useTransition();

  function move(id: string, dir: "up" | "down") {
    setFeedback(null);
    startTransition(async () => {
      const res = await reorderCategoryAction(id, dir);
      setFeedback({ ok: res.ok, message: res.message });
      router.refresh();
    });
  }

  function toggleVisible(cat: CategoryListRow) {
    setFeedback(null);
    startTransition(async () => {
      const res = await toggleCategoryVisibilityAction(cat.id, !cat.visible);
      setFeedback({ ok: res.ok, message: res.message, warning: res.warning });
      router.refresh();
    });
  }

  function remove(cat: CategoryListRow) {
    if (
      !window.confirm(
        `Delete "${cat.name}"? Any camps assigned to it will be KEPT safely (never deleted).`
      )
    ) {
      return;
    }
    setFeedback(null);
    startTransition(async () => {
      const res = await deleteCategoryAction(cat.id);
      setFeedback({ ok: res.ok, message: res.message, warning: res.warning });
      router.refresh();
    });
  }

  return (
    <div className="admin-stack">
      <div className="admin-toolbar">
        <p className="admin-muted">
          All visible categories appear on the home page in this order.
        </p>
        <Link href="/admin/camp-categories/new" className="button admin-mini-btn is-primary">
          + New category
        </Link>
      </div>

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

      {categories.length === 0 ? (
        <div className="admin-empty-panel">
          <h2>No categories yet</h2>
          <p>Add a category such as Junior Camps or Senior Camps.</p>
        </div>
      ) : (
        <div className="admin-table-list">
          {categories.map((cat, idx) => (
            <div key={cat.id} className="admin-list-row">
              <div className="admin-list-main">
                <div className="camp-admin-title-row">
                  <strong>{cat.name}</strong>
                  <span
                    className={`admin-status-pill ${cat.visible ? "is-published" : "is-archived"}`}
                  >
                    {cat.visible ? "Visible" : "Hidden"}
                  </span>
                </div>
                <span className="admin-muted">
                  /camps/{cat.slug} · {cat.campCount}{" "}
                  {cat.campCount === 1 ? "camp" : "camps"}
                </span>
              </div>

              <div className="admin-list-actions">
                <button
                  type="button"
                  className="admin-mini-btn"
                  disabled={pending || idx === 0}
                  onClick={() => move(cat.id, "up")}
                  aria-label={`Move ${cat.name} up`}
                >
                  ↑
                </button>
                <button
                  type="button"
                  className="admin-mini-btn"
                  disabled={pending || idx === categories.length - 1}
                  onClick={() => move(cat.id, "down")}
                  aria-label={`Move ${cat.name} down`}
                >
                  ↓
                </button>
                <Link
                  href={`/admin/camp-categories/${cat.id}`}
                  className="admin-mini-btn is-primary"
                >
                  Edit &amp; order camps
                </Link>
                {cat.visible && (
                  <Link
                    href={`/camps/${cat.slug}`}
                    target="_blank"
                    className="admin-mini-btn"
                  >
                    Live
                  </Link>
                )}
                <button
                  type="button"
                  className="admin-mini-btn"
                  disabled={pending}
                  onClick={() => toggleVisible(cat)}
                >
                  {cat.visible ? "Hide" : "Show"}
                </button>
                <button
                  type="button"
                  className="admin-mini-btn is-danger"
                  disabled={pending}
                  onClick={() => remove(cat)}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
