"use client";
import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormattedTextarea } from "@/components/admin/formatted-textarea";
import {
  InlineImageUpload,
  type AdminMediaItem
} from "@/components/admin/inline-image-upload";
import { deleteCategoryAction, saveCategoryAction } from "@/lib/camps/actions";
import { slugify } from "@/lib/camps/schemas";

export type CategoryEditorInitial = {
  id?: string;
  name: string;
  slug: string;
  intro: string;
  card_media_id: string;
  banner_media_id: string;
  sort_order: number;
  visible: boolean;
  seo_title: string;
  seo_description: string;
};

export type CampRefItem = {
  id: string;
  name: string;
  slug: string;
  status: string;
};

export function CategoryEditor({
  initial,
  allCamps,
  initialOrderedCampIds,
  initialMedia
}: {
  initial: CategoryEditorInitial;
  allCamps: CampRefItem[];
  initialOrderedCampIds: string[];
  initialMedia: AdminMediaItem[];
}) {
  const router = useRouter();
  const [form, setForm] = useState<CategoryEditorInitial>(initial);
  const [orderedIds, setOrderedIds] = useState<string[]>(initialOrderedCampIds);
  const [addCampId, setAddCampId] = useState("");
  const [media, setMedia] = useState<AdminMediaItem[]>(initialMedia);
  const [slugTouched, setSlugTouched] = useState(Boolean(initial.id));
  const [dirty, setDirty] = useState(false);
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
    warning?: string;
  } | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  function patch<K extends keyof CategoryEditorInitial>(
    key: K,
    value: CategoryEditorInitial[K]
  ) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
  }

  function handleNameChange(name: string) {
    setForm((prev) => ({
      ...prev,
      name,
      slug: slugTouched ? prev.slug : slugify(name)
    }));
    setDirty(true);
  }

  function moveCamp(index: number, delta: number) {
    setOrderedIds((prev) => {
      const next = [...prev];
      const target = index + delta;
      if (target < 0 || target >= next.length) return prev;
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
    setDirty(true);
  }

  function removeCamp(id: string) {
    setOrderedIds((prev) => prev.filter((x) => x !== id));
    setDirty(true);
  }

  function addCamp() {
    if (!addCampId || orderedIds.includes(addCampId)) return;
    setOrderedIds((prev) => [...prev, addCampId]);
    setAddCampId("");
    setDirty(true);
  }

  function handleSave() {
    setFeedback(null);
    startTransition(async () => {
      const result = await saveCategoryAction({
        ...form,
        card_media_id: form.card_media_id || null,
        banner_media_id: form.banner_media_id || null,
        ordered_camp_ids: orderedIds
      });
      setFeedback({
        ok: result.ok,
        message: result.message,
        warning: result.warning
      });
      if (result.ok) {
        setDirty(false);
        if (!form.id && result.id) {
          router.replace(`/admin/camp-categories/${result.id}`);
        } else {
          router.refresh();
        }
      }
    });
  }

  function handleDelete() {
    if (!form.id) return;
    if (
      !window.confirm(
        `Delete category "${form.name}"? Camps inside it will NOT be deleted.`
      )
    ) {
      return;
    }
    startTransition(async () => {
      const result = await deleteCategoryAction(form.id!);
      if (result.ok) {
        setDirty(false);
        router.push("/admin/camp-categories");
        router.refresh();
      } else {
        setFeedback({ ok: false, message: result.message });
      }
    });
  }

  const campMap = new Map(allCamps.map((c) => [c.id, c]));
  const availableToAdd = allCamps.filter((c) => !orderedIds.includes(c.id));

  return (
    <div className="admin-stack">
      {/* ONE sticky Save bar */}
      <div className="admin-sticky-bar">
        <div className="admin-sticky-info">
          <Link href="/admin/camp-categories" className="admin-mini-btn">
            ← All categories
          </Link>
          {dirty ? (
            <span className="admin-dirty-pill">Unsaved changes</span>
          ) : (
            <span className="admin-saved-pill">All changes saved</span>
          )}
        </div>
        <div className="admin-toolbar-actions">
          {form.id && form.visible && (
            <Link
              href={`/camps/${form.slug}`}
              target="_blank"
              className="admin-mini-btn"
            >
              View live
            </Link>
          )}
          {form.id && (
            <button
              type="button"
              className="admin-danger-btn"
              onClick={handleDelete}
              disabled={pending}
            >
              Delete
            </button>
          )}
          <button
            type="button"
            className="button admin-mini-btn is-primary"
            onClick={handleSave}
            disabled={pending}
          >
            {pending ? "Saving…" : "Save category"}
          </button>
        </div>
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

      <section className="admin-panel">
        <h2>Category details</h2>
        <div className="admin-form-grid">
          <label>
            Category name
            <input
              type="text"
              value={form.name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="e.g. Junior Camps"
            />
          </label>
          <label>
            URL slug (old links redirect automatically)
            <input
              type="text"
              value={form.slug}
              onChange={(e) => {
                setSlugTouched(true);
                patch("slug", e.target.value.toLowerCase());
              }}
              placeholder="junior-camps"
            />
          </label>
          <label className="camp-admin-inline-check admin-full">
            <input
              type="checkbox"
              checked={form.visible}
              onChange={(e) => patch("visible", e.target.checked)}
            />
            <span>Visible on the website (untick to hide this category publicly)</span>
          </label>
          <div className="admin-full">
            <FormattedTextarea
              label="Short intro (shown on home card and category banner)"
              value={form.intro}
              onChange={(v) => patch("intro", v)}
              rows={3}
            />
          </div>
        </div>
      </section>

      <section className="admin-panel">
        <h2>Images</h2>
        <InlineImageUpload
          label="Card image (home page)"
          selectedId={form.card_media_id}
          media={media}
          onMediaUploaded={(item) => setMedia((prev) => [item, ...prev])}
          onSelect={(id) => patch("card_media_id", id)}
          onClear={() => patch("card_media_id", "")}
        />
        <InlineImageUpload
          label="Banner image (category page header)"
          selectedId={form.banner_media_id}
          media={media}
          onMediaUploaded={(item) => setMedia((prev) => [item, ...prev])}
          onSelect={(id) => patch("banner_media_id", id)}
          onClear={() => patch("banner_media_id", "")}
        />
      </section>

      <section className="admin-panel">
        <h2>Camps inside this category</h2>
        <p className="admin-muted">
          Order here controls how camps appear on this category page only. Removing a camp here does NOT delete the camp.
        </p>

        <div className="camp-add-link-row">
          <select
            value={addCampId}
            onChange={(e) => setAddCampId(e.target.value)}
            aria-label="Choose a camp to add"
          >
            <option value="">Choose a camp to add…</option>
            {availableToAdd.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.status})
              </option>
            ))}
          </select>
          <button
            type="button"
            className="admin-mini-btn is-primary"
            onClick={addCamp}
            disabled={!addCampId}
          >
            Add camp
          </button>
        </div>

        {orderedIds.length === 0 ? (
          <p className="admin-muted">No camps assigned to this category yet.</p>
        ) : (
          <div className="admin-table-list">
            {orderedIds.map((id, idx) => {
              const camp = campMap.get(id);
              if (!camp) return null;
              return (
                <div key={id} className="admin-list-row">
                  <div className="admin-list-main">
                    <strong>{camp.name}</strong>
                    <span className="admin-muted">
                      /{camp.slug} · {camp.status}
                    </span>
                  </div>
                  <div className="admin-list-actions">
                    <button
                      type="button"
                      className="admin-mini-btn"
                      disabled={idx === 0}
                      onClick={() => moveCamp(idx, -1)}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className="admin-mini-btn"
                      disabled={idx === orderedIds.length - 1}
                      onClick={() => moveCamp(idx, 1)}
                    >
                      ↓
                    </button>
                    <Link href={`/admin/camps/${camp.id}`} className="admin-mini-btn">
                      Edit
                    </Link>
                    <button
                      type="button"
                      className="admin-mini-btn is-danger"
                      onClick={() => removeCamp(id)}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="admin-panel">
        <h2>Search &amp; sharing (optional)</h2>
        <div className="admin-form-grid">
          <label className="admin-full">
            SEO page title
            <input
              type="text"
              value={form.seo_title}
              onChange={(e) => patch("seo_title", e.target.value)}
            />
          </label>
          <label className="admin-full">
            SEO description
            <textarea
              rows={2}
              value={form.seo_description}
              onChange={(e) => patch("seo_description", e.target.value)}
            />
          </label>
        </div>
      </section>
    </div>
  );
}
