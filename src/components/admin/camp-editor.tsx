"use client";
import { useEffect, useState, useTransition, type ChangeEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormattedTextarea } from "@/components/admin/formatted-textarea";
import {
  InlineImageUpload,
  type AdminMediaItem
} from "@/components/admin/inline-image-upload";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import {
  deleteCampAction,
  duplicateCampAction,
  saveCampAction
} from "@/lib/camps/actions";
import { slugify } from "@/lib/camps/schemas";

export type CampCategoryOption = {
  id: string;
  name: string;
  slug: string;
  visible: boolean;
};

export type CampEditorInitial = {
  id?: string;
  name: string;
  slug: string;
  location: string;
  short_summary: string;
  overview: string;
  duration: string;
  dates: string;
  age_group: string;
  difficulty: string;
  highlights: string[];
  inclusions: string[];
  exclusions: string[];
  things_to_carry: string[];
  price_rupees: string;
  price_note: string;
  hero_media_id: string;
  gallery_media_ids: string[];
  itinerary_pdf_path: string;
  itinerary_pdf_name: string;
  brochure_drive_url: string;
  category_ids: string[];
  canonical_category_id: string;
  is_placeholder: boolean;
  status: "draft" | "published" | "archived";
  seo_title: string;
  seo_description: string;
};

const toLines = (arr: string[]) => arr.join("\n");
const fromLines = (s: string) =>
  s
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean);

export function CampEditor({
  initial,
  categories,
  initialMedia
}: {
  initial: CampEditorInitial;
  categories: CampCategoryOption[];
  initialMedia: AdminMediaItem[];
}) {
  const router = useRouter();
  const [form, setForm] = useState<CampEditorInitial>(initial);
  const [highlightsText, setHighlightsText] = useState(toLines(initial.highlights));
  const [inclusionsText, setInclusionsText] = useState(toLines(initial.inclusions));
  const [exclusionsText, setExclusionsText] = useState(toLines(initial.exclusions));
  const [carryText, setCarryText] = useState(toLines(initial.things_to_carry));
  const [media, setMedia] = useState<AdminMediaItem[]>(initialMedia);
  const [slugTouched, setSlugTouched] = useState(Boolean(initial.id));
  const [dirty, setDirty] = useState(false);
  const [pdfUploading, setPdfUploading] = useState(false);
  const [pdfError, setPdfError] = useState("");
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

  function patch<K extends keyof CampEditorInitial>(
    key: K,
    value: CampEditorInitial[K]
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

  function toggleCategory(catId: string) {
    setForm((prev) => {
      const exists = prev.category_ids.includes(catId);
      const nextIds = exists
        ? prev.category_ids.filter((id) => id !== catId)
        : [...prev.category_ids, catId];
      const nextCanon = nextIds.includes(prev.canonical_category_id)
        ? prev.canonical_category_id
        : nextIds[0] ?? "";
      return {
        ...prev,
        category_ids: nextIds,
        canonical_category_id: nextCanon
      };
    });
    setDirty(true);
  }

  function addGalleryPhoto(mediaId: string) {
    if (!mediaId) return;
    setForm((prev) =>
      prev.gallery_media_ids.includes(mediaId)
        ? prev
        : { ...prev, gallery_media_ids: [...prev.gallery_media_ids, mediaId] }
    );
    setDirty(true);
  }

  function moveGalleryPhoto(index: number, delta: number) {
    setForm((prev) => {
      const arr = [...prev.gallery_media_ids];
      const next = index + delta;
      if (next < 0 || next >= arr.length) return prev;
      const [moved] = arr.splice(index, 1);
      arr.splice(next, 0, moved);
      return { ...prev, gallery_media_ids: arr };
    });
    setDirty(true);
  }

  function removeGalleryPhoto(mediaId: string) {
    setForm((prev) => ({
      ...prev,
      gallery_media_ids: prev.gallery_media_ids.filter((id) => id !== mediaId)
    }));
    setDirty(true);
  }

  async function handlePdfUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setPdfError("");

    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setPdfError("Only PDF files are allowed for the itinerary.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setPdfError("PDF must be 10 MB or smaller.");
      return;
    }

    setPdfUploading(true);
    try {
      const res = await fetch("/api/admin/camps/pdf-upload-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filename: file.name,
          contentType: "application/pdf",
          sizeBytes: file.size
        })
      });
      if (!res.ok) {
        const body = (await res.json()) as { message?: string };
        throw new Error(body.message || "Could not prepare PDF upload.");
      }
      const { path, token, filename } = (await res.json()) as {
        path: string;
        token: string;
        filename: string;
      };

      const supabase = createSupabaseBrowserClient();
      const { error: uploadErr } = await supabase.storage
        .from("camp-pdfs")
        .uploadToSignedUrl(path, token, file, { contentType: "application/pdf" });
      if (uploadErr) throw uploadErr;

      setForm((prev) => ({
        ...prev,
        itinerary_pdf_path: path,
        itinerary_pdf_name: filename
      }));
      setDirty(true);
    } catch (err) {
      setPdfError(err instanceof Error ? err.message : "PDF upload failed.");
    } finally {
      setPdfUploading(false);
    }
  }

  function handleSave() {
    setFeedback(null);
    startTransition(async () => {
      try {
        const result = await saveCampAction({
          ...form,
          highlights: fromLines(highlightsText),
          inclusions: fromLines(inclusionsText),
          exclusions: fromLines(exclusionsText),
          things_to_carry: fromLines(carryText),
          hero_media_id: form.hero_media_id || null,
          canonical_category_id: form.canonical_category_id || null
        });
        setFeedback({
          ok: result.ok,
          message: result.message,
          warning: result.warning
        });
        if (result.ok) {
          setDirty(false);
          if (!form.id && result.id) {
            router.replace(`/admin/camps/${result.id}`);
          } else {
            router.refresh();
          }
        }
      } catch (err) {
        setFeedback({
          ok: false,
          message: err instanceof Error ? err.message : "Could not save camp right now."
        });
      }
    });
  }

  function handleDuplicate() {
    if (!form.id) return;
    if (dirty && !window.confirm("Save changes first? Duplicating copies the last saved version.")) {
      return;
    }
    startTransition(async () => {
      const result = await duplicateCampAction(form.id!);
      if (result.ok && result.id) {
        router.push(`/admin/camps/${result.id}`);
      } else {
        setFeedback({ ok: false, message: result.message });
      }
    });
  }

  function handleDelete() {
    if (!form.id) return;
    if (!window.confirm(`Delete "${form.name}"? Its itinerary PDF will also be removed.`)) {
      return;
    }
    startTransition(async () => {
      const result = await deleteCampAction(form.id!);
      if (result.ok) {
        setDirty(false);
        router.push("/admin/camps");
        router.refresh();
      } else {
        setFeedback({ ok: false, message: result.message });
      }
    });
  }

  const selectedVisibleCategories = categories.filter(
    (c) => form.category_ids.includes(c.id) && c.visible
  );
  const noVisibleCategory = form.status === "published" && selectedVisibleCategories.length === 0;

  return (
    <div className="admin-stack">
      {/* ONE sticky Save bar with unsaved indicator */}
      <div className="admin-sticky-bar">
        <div className="admin-sticky-info">
          <Link href="/admin/camps" className="admin-mini-btn">
            ← All camps
          </Link>
          {dirty ? (
            <span className="admin-dirty-pill">Unsaved changes</span>
          ) : (
            <span className="admin-saved-pill">All changes saved</span>
          )}
        </div>
        <div className="admin-toolbar-actions">
          {form.id && (
            <>
              <Link
                href={`/admin/preview/camps/${form.id}`}
                target="_blank"
                className="admin-mini-btn"
              >
                Preview
              </Link>
              <button
                type="button"
                className="admin-mini-btn"
                onClick={handleDuplicate}
                disabled={pending}
              >
                Duplicate
              </button>
              <button
                type="button"
                className="admin-danger-btn"
                onClick={handleDelete}
                disabled={pending}
              >
                Delete
              </button>
            </>
          )}
          <button
            type="button"
            className="button admin-mini-btn is-primary"
            onClick={handleSave}
            disabled={pending || pdfUploading}
          >
            {pending ? "Saving…" : "Save camp"}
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
      {noVisibleCategory && (
        <p className="admin-warning-box" role="alert">
          This camp is set to <strong>Published</strong>, but it has no visible category ticked.
          Visitors cannot reach it until you tick at least one visible category.
        </p>
      )}

      {/* Basic details */}
      <section className="admin-panel">
        <div className="admin-panel-head">
          <h2>Camp basics</h2>
          {form.is_placeholder && (
            <span className="admin-status-pill is-draft">Placeholder</span>
          )}
        </div>

        <div className="admin-form-grid">
          <label>
            Camp name
            <input
              type="text"
              value={form.name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="e.g. Sahyadri Nature Camp"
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
              placeholder="sahyadri-nature-camp"
            />
          </label>
          <label>
            Status
            <select
              value={form.status}
              onChange={(e) =>
                patch("status", e.target.value as CampEditorInitial["status"])
              }
            >
              <option value="draft">Draft (hidden from visitors)</option>
              <option value="published">Published (live on website)</option>
              <option value="archived">Archived (hidden)</option>
            </select>
          </label>
          <label>
            Location
            <input
              type="text"
              value={form.location}
              onChange={(e) => patch("location", e.target.value)}
              placeholder="e.g. Uttarakhand / Maharashtra"
            />
          </label>
          <div className="admin-full">
            <FormattedTextarea
              label="Short summary (shown on category cards & hero)"
              value={form.short_summary}
              onChange={(v) => patch("short_summary", v)}
              rows={2}
              maxLength={400}
              placeholder="A brief 2–3 line description shown on camp cards."
            />
          </div>
          <div className="admin-full">
            <FormattedTextarea
              label="Full overview (shown on camp detail page — empty sections are hidden)"
              value={form.overview}
              onChange={(v) => patch("overview", v)}
              rows={6}
              maxLength={6000}
              placeholder="Describe the camp experience. Use Bold and emojis if helpful."
            />
          </div>
        </div>
      </section>

      {/* Categories & canonical URL */}
      <section className="admin-panel">
        <h2>Categories (tick all that apply)</h2>
        <p className="admin-muted">
          A camp can appear in multiple categories at once. One edit updates it everywhere.
        </p>

        <div className="camp-cat-check-grid">
          {categories.map((cat) => (
            <label key={cat.id} className="camp-cat-check-item">
              <input
                type="checkbox"
                checked={form.category_ids.includes(cat.id)}
                onChange={() => toggleCategory(cat.id)}
              />
              <span>
                <strong>{cat.name}</strong>
                {!cat.visible && <small className="admin-muted"> (Hidden)</small>}
              </span>
            </label>
          ))}
          {categories.length === 0 && (
            <p className="admin-muted">
              No categories exist yet. Create one in{" "}
              <Link href="/admin/camp-categories">Categories</Link>.
            </p>
          )}
        </div>

        {form.category_ids.length > 1 && (
          <div className="admin-form-grid">
            <label className="admin-full">
              Main (canonical) URL category for Google / sitemap
              <select
                value={form.canonical_category_id}
                onChange={(e) => patch("canonical_category_id", e.target.value)}
              >
                {categories
                  .filter((c) => form.category_ids.includes(c.id))
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} (/camps/{c.slug}/{form.slug || "camp-slug"})
                    </option>
                  ))}
              </select>
            </label>
          </div>
        )}
      </section>

      {/* Details & Pricing */}
      <section className="admin-panel">
        <h2>Camp details &amp; price</h2>
        <p className="admin-muted">Leave any field empty to hide it on the live page.</p>

        <div className="admin-form-grid">
          <label>
            Duration
            <input
              type="text"
              value={form.duration}
              onChange={(e) => patch("duration", e.target.value)}
              placeholder="e.g. 5 Days / 4 Nights"
            />
          </label>
          <label>
            Dates
            <textarea
              rows={3}
              value={form.dates}
              onChange={(e) => patch("dates", e.target.value)}
              placeholder={"25 April to 28 April\n1 May to 4 May\n16 May to 19 May"}
              style={{ resize: "vertical" }}
            />
          </label>
          <label>
            Age group
            <input
              type="text"
              value={form.age_group}
              onChange={(e) => patch("age_group", e.target.value)}
              placeholder="e.g. 10 to 14 years"
            />
          </label>
          <label>
            Difficulty
            <input
              type="text"
              value={form.difficulty}
              onChange={(e) => patch("difficulty", e.target.value)}
              placeholder="e.g. Easy / Moderate"
            />
          </label>
          <label>
            Price in rupees (₹) — leave empty to hide price
            <input
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              value={form.price_rupees}
              onChange={(e) => patch("price_rupees", e.target.value)}
              placeholder="e.g. 12500"
            />
          </label>
          <label>
            Price note (optional)
            <textarea
              rows={3}
              value={form.price_note}
              onChange={(e) => patch("price_note", e.target.value)}
              placeholder={"Ex-Pune: ₹12,000\nEx-Mumbai: ₹13,000\nEx-Nashik: ₹12,500"}
              style={{ resize: "vertical" }}
            />
          </label>
        </div>
      </section>

      {/* Lists */}
      <section className="admin-panel">
        <h2>Lists (one item per line — leave blank to hide)</h2>
        <div className="admin-form-grid">
          <label className="admin-full">
            Highlights / Itinerary (start each day with &ldquo;Day 1:&rdquo;, &ldquo;Day 2:&rdquo;, etc. — extra lines stay grouped under that day)
            <textarea
              rows={6}
              value={highlightsText}
              onChange={(e) => {
                setHighlightsText(e.target.value);
                setDirty(true);
              }}
              placeholder={"Day 1: Arrival at camp & orientation\nEvening campfire and ice-breaker games\nDay 2: Morning nature trail & waterfall trek\nAfternoon team-building activities"}
              style={{ resize: "vertical" }}
            />
          </label>
          <label>
            What is included
            <textarea
              rows={4}
              value={inclusionsText}
              onChange={(e) => {
                setInclusionsText(e.target.value);
                setDirty(true);
              }}
            />
          </label>
          <label>
            What is not included
            <textarea
              rows={4}
              value={exclusionsText}
              onChange={(e) => {
                setExclusionsText(e.target.value);
                setDirty(true);
              }}
            />
          </label>
          <label className="admin-full">
            Things to carry
            <textarea
              rows={4}
              value={carryText}
              onChange={(e) => {
                setCarryText(e.target.value);
                setDirty(true);
              }}
            />
          </label>
        </div>
      </section>

      {/* Images & Itinerary PDF */}
      <section className="admin-panel">
        <h2>Photos &amp; Itinerary PDF</h2>

        <InlineImageUpload
          label="Hero / card image"
          selectedId={form.hero_media_id}
          media={media}
          onMediaUploaded={(item) => setMedia((prev) => [item, ...prev])}
          onSelect={(id) => patch("hero_media_id", id)}
          onClear={() => patch("hero_media_id", "")}
        />

        <div className="camp-admin-gallery-block">
          <span className="admin-field-label">Photo gallery</span>
          <InlineImageUpload
            label="Add a photo to gallery"
            selectedId=""
            media={media}
            onMediaUploaded={(item) => setMedia((prev) => [item, ...prev])}
            onSelect={addGalleryPhoto}
          />
          {form.gallery_media_ids.length > 0 && (
            <ul className="camp-admin-gallery-list">
              {form.gallery_media_ids.map((id, idx) => {
                const m = media.find((x) => x.id === id);
                return (
                  <li key={id} className="camp-admin-gallery-item">
                    {m?.url ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img src={m.url} alt={m.alt} />
                    ) : (
                      <div className="camp-admin-img-miss">Missing</div>
                    )}
                    <div className="camp-admin-gallery-actions">
                      <button
                        type="button"
                        className="admin-mini-btn"
                        disabled={idx === 0}
                        onClick={() => moveGalleryPhoto(idx, -1)}
                        aria-label="Move photo left"
                      >
                        ←
                      </button>
                      <button
                        type="button"
                        className="admin-mini-btn"
                        disabled={idx === form.gallery_media_ids.length - 1}
                        onClick={() => moveGalleryPhoto(idx, 1)}
                        aria-label="Move photo right"
                      >
                        →
                      </button>
                      <button
                        type="button"
                        className="admin-mini-btn is-danger"
                        onClick={() => removeGalleryPhoto(id)}
                      >
                        Remove
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="camp-admin-pdf-box">
          <span className="admin-field-label">Itinerary PDF (PDF only, max 10 MB)</span>
          {form.itinerary_pdf_path ? (
            <div className="camp-admin-pdf-current">
              <span>{form.itinerary_pdf_name || "itinerary.pdf"}</span>
              <div className="admin-toolbar-actions">
                {form.id && (
                  <a
                    href={`/api/camps/${form.id}/itinerary-pdf`}
                    target="_blank"
                    rel="noreferrer"
                    className="admin-mini-btn"
                  >
                    Download
                  </a>
                )}
                <label className="admin-mini-btn camp-file-btn">
                  {pdfUploading ? "Uploading…" : "Replace PDF"}
                  <input
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={handlePdfUpload}
                    disabled={pdfUploading}
                    hidden
                  />
                </label>
                <button
                  type="button"
                  className="admin-mini-btn is-danger"
                  onClick={() => {
                    setForm((prev) => ({
                      ...prev,
                      itinerary_pdf_path: "",
                      itinerary_pdf_name: ""
                    }));
                    setDirty(true);
                  }}
                >
                  Remove PDF
                </button>
              </div>
            </div>
          ) : (
            <div className="camp-admin-pdf-empty">
              <p className="admin-muted">
                No PDF uploaded yet. The download button stays hidden on the website until you upload one.
              </p>
              <label className="admin-mini-btn is-primary camp-file-btn">
                {pdfUploading ? "Uploading PDF…" : "Upload itinerary PDF"}
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={handlePdfUpload}
                  disabled={pdfUploading}
                  hidden
                />
              </label>
            </div>
          )}
          {pdfError && <p className="admin-error">{pdfError}</p>}
        </div>

        <div className="camp-admin-pdf-box">
          <label className="admin-full">
            Google Drive Brochure Link (Optional)
            <input
              type="url"
              value={form.brochure_drive_url}
              onChange={(e) => patch("brochure_drive_url", e.target.value)}
              placeholder="https://drive.google.com/file/d/..."
            />
          </label>
          <p className="admin-muted">
            Paste a Google Drive sharing link to show a &ldquo;Download Camp Brochure&rdquo; button on this camp&apos;s page (opens in a new tab). Make sure the Drive file&apos;s sharing permission is set to &ldquo;Anyone with the link → Viewer&rdquo; so visitors can open it. Leave empty to hide the button.
          </p>
        </div>
      </section>

      {/* SEO */}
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
          <label className="camp-admin-inline-check admin-full">
            <input
              type="checkbox"
              checked={form.is_placeholder}
              onChange={(e) => patch("is_placeholder", e.target.checked)}
            />
            <span>Mark as placeholder / sample camp</span>
          </label>
        </div>
      </section>
    </div>
  );
}
