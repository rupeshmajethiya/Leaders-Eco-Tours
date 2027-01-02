"use client";
import { useEffect, useState, useTransition, type ChangeEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormattedTextarea } from "@/components/admin/formatted-textarea";
import {
  InlineImageUpload,
  type AdminMediaItem
} from "@/components/admin/inline-image-upload";
import { CampGalleryManager } from "@/components/admin/camp-gallery-manager";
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
  highlights: string[];
  inclusions: string[];
  exclusions: string[];
  things_to_carry: string[];
  faqs: Array<{ question: string; answer: string }>;
  price_rupees: string;
  price_note: string;
  hero_media_id: string;
  gallery_media_ids: string[];
  gallery_captions: Record<string, string>;
  gallery_cover_media_id: string;
  itinerary_pdf_path: string;
  itinerary_pdf_name: string;
  brochure_drive_url: string;
  category_ids: string[];
  category_sort_orders: Record<string, number>;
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
  const [activeTab, setActiveTab] = useState<
    "basics" | "details" | "lists" | "media" | "faqs" | "seo"
  >("basics");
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
      const nextOrders = { ...prev.category_sort_orders };
      if (!exists && nextOrders[catId] === undefined) {
        nextOrders[catId] = 1;
      }
      return {
        ...prev,
        category_ids: nextIds,
        category_sort_orders: nextOrders,
        canonical_category_id: nextCanon
      };
    });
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
          faqs: form.faqs
            .map((f) => ({ question: f.question.trim(), answer: f.answer.trim() }))
            .filter((f) => f.question.length > 0 && f.answer.length > 0),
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

      <div className="admin-camp-tabs" data-active-camp-tab={activeTab}>
        <nav
          className="admin-settings-tabbar"
          role="tablist"
          aria-label="Camp editor sections"
        >
          {(
            [
              ["basics", "Basics"],
              ["details", "Details & Price"],
              ["lists", "Itinerary & Lists"],
              ["media", "Media & PDF"],
              ["faqs", "FAQs"],
              ["seo", "SEO"]
            ] as const
          ).map(([key, label]) => {
            const isActive = activeTab === key;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`admin-settings-tab${isActive ? " is-active" : ""}`}
                onClick={() => setActiveTab(key)}
              >
                {label}
              </button>
            );
          })}
        </nav>

        {/* Basic details */}
        <section className="admin-panel" data-camp-tab="basics">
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
      <section className="admin-panel" data-camp-tab="basics">
        <h2>Categories (tick all that apply)</h2>
        <p className="admin-muted">
          A camp can appear in multiple categories at once. One edit updates it everywhere.
        </p>

        <div className="camp-cat-check-grid">
          {categories.map((cat) => {
            const checked = form.category_ids.includes(cat.id);
            const orderVal = form.category_sort_orders[cat.id] ?? 1;
            return (
              <div key={cat.id} className="camp-cat-check-item" style={{ justifyContent: "space-between", gap: "0.75rem" }}>
                <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", cursor: "pointer", flex: 1 }}>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleCategory(cat.id)}
                  />
                  <span>
                    <strong>{cat.name}</strong>
                    {!cat.visible && <small className="admin-muted"> (Hidden)</small>}
                  </span>
                </label>
                {checked && (
                  <label style={{ display: "flex", alignItems: "center", gap: "0.35rem", fontSize: "0.85rem", whiteSpace: "nowrap" }}>
                    <span className="admin-muted">Display Order</span>
                    <input
                      type="number"
                      min={1}
                      step={1}
                      value={orderVal}
                      onChange={(e) => {
                        const parsed = parseInt(e.target.value, 10);
                        const nextVal = Number.isNaN(parsed) || parsed < 1 ? 1 : parsed;
                        setForm((prev) => ({
                          ...prev,
                          category_sort_orders: {
                            ...prev.category_sort_orders,
                            [cat.id]: nextVal
                          }
                        }));
                        setDirty(true);
                      }}
                      style={{ width: "4.5rem", padding: "0.25rem 0.4rem" }}
                      aria-label={`Display Order for ${cat.name}`}
                    />
                  </label>
                )}
              </div>
            );
          })}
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
      <section className="admin-panel" data-camp-tab="details">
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
      <section className="admin-panel" data-camp-tab="lists">
        <h2>Lists (one item per line — leave blank to hide)</h2>
        <div className="admin-form-grid">
          <label className="admin-full">
            Itinerary (start each day with &ldquo;Day 1:&rdquo;, &ldquo;Day 2:&rdquo;, etc. — extra lines stay grouped under that day)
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
      <section className="admin-panel" data-camp-tab="media">
        <h2>Photos &amp; Itinerary PDF</h2>

        <InlineImageUpload
          label="Hero / card image"
          selectedId={form.hero_media_id}
          media={media}
          onMediaUploaded={(item) => setMedia((prev) => [item, ...prev])}
          onSelect={(id) => patch("hero_media_id", id)}
          onClear={() => patch("hero_media_id", "")}
        />

        <CampGalleryManager
          galleryIds={form.gallery_media_ids}
          captions={form.gallery_captions}
          coverId={form.gallery_cover_media_id}
          media={media}
          onMediaUploaded={(items) => setMedia((prev) => [...items, ...prev])}
          onChange={(next) => {
            setForm((prev) => ({
              ...prev,
              gallery_media_ids: next.gallery_media_ids,
              gallery_captions: next.gallery_captions,
              gallery_cover_media_id: next.gallery_cover_media_id
            }));
            setDirty(true);
          }}
        />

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
            Google Drive Camp Photos Link (Backup / Optional)
            <input
              type="url"
              value={form.brochure_drive_url}
              onChange={(e) => patch("brochure_drive_url", e.target.value)}
              placeholder="https://drive.google.com/file/d/..."
            />
          </label>
          <p className="admin-muted">
            Kept as backup information. The public &ldquo;Camp Photos&rdquo; button now opens the integrated photo gallery pop-up above and hides automatically if no gallery photos are uploaded.
          </p>
        </div>
      </section>

      {/* FAQs */}
      <section className="admin-panel" data-camp-tab="faqs">
        <div className="admin-panel-head">
          <h2>FAQs (optional)</h2>
          <button
            type="button"
            className="admin-mini-btn"
            onClick={() => {
              setForm((prev) => ({
                ...prev,
                faqs: [...prev.faqs, { question: "", answer: "" }]
              }));
              setDirty(true);
            }}
          >
            + Add FAQ
          </button>
        </div>
        {form.faqs.length === 0 ? (
          <p className="admin-muted">
            No FAQs added yet. The FAQs section and navigation tab stay hidden on the website until at least one FAQ is saved.
          </p>
        ) : (
          <div className="admin-stack" style={{ gap: "0.9rem" }}>
            {form.faqs.map((faq, idx) => (
              <div
                key={`camp-faq-edit-${idx}`}
                style={{
                  border: "1px solid rgba(27, 69, 53, 0.16)",
                  borderRadius: "0.5rem",
                  padding: "0.9rem",
                  background: "#fafcfb"
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "0.5rem",
                    marginBottom: "0.6rem"
                  }}
                >
                  <strong>FAQ {idx + 1}</strong>
                  <div style={{ display: "flex", gap: "0.35rem" }}>
                    <button
                      type="button"
                      className="admin-mini-btn"
                      aria-label={`Move FAQ ${idx + 1} up`}
                      disabled={idx === 0}
                      onClick={() => {
                        setForm((prev) => {
                          const next = [...prev.faqs];
                          const [moved] = next.splice(idx, 1);
                          next.splice(idx - 1, 0, moved);
                          return { ...prev, faqs: next };
                        });
                        setDirty(true);
                      }}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className="admin-mini-btn"
                      aria-label={`Move FAQ ${idx + 1} down`}
                      disabled={idx === form.faqs.length - 1}
                      onClick={() => {
                        setForm((prev) => {
                          const next = [...prev.faqs];
                          const [moved] = next.splice(idx, 1);
                          next.splice(idx + 1, 0, moved);
                          return { ...prev, faqs: next };
                        });
                        setDirty(true);
                      }}
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      className="admin-mini-btn is-danger"
                      aria-label={`Delete FAQ ${idx + 1}`}
                      onClick={() => {
                        setForm((prev) => ({
                          ...prev,
                          faqs: prev.faqs.filter((_, i) => i !== idx)
                        }));
                        setDirty(true);
                      }}
                    >
                      Delete
                    </button>
                  </div>
                </div>
                <div className="admin-stack">
                  <label style={{ display: "flex", flexDirection: "column", gap: "0.3rem", width: "100%" }}>
                    Question
                    <input
                      type="text"
                      maxLength={300}
                      value={faq.question}
                      onChange={(e) => {
                        const val = e.target.value;
                        setForm((prev) => ({
                          ...prev,
                          faqs: prev.faqs.map((item, i) =>
                            i === idx ? { ...item, question: val } : item
                          )
                        }));
                        setDirty(true);
                      }}
                      style={{ width: "100%" }}
                    />
                  </label>
                  <label style={{ display: "flex", flexDirection: "column", gap: "0.3rem", width: "100%" }}>
                    Answer
                    <textarea
                      rows={3}
                      maxLength={3000}
                      value={faq.answer}
                      onChange={(e) => {
                        const val = e.target.value;
                        setForm((prev) => ({
                          ...prev,
                          faqs: prev.faqs.map((item, i) =>
                            i === idx ? { ...item, answer: val } : item
                          )
                        }));
                        setDirty(true);
                      }}
                      style={{ width: "100%", resize: "vertical" }}
                    />
                  </label>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* SEO */}
      <section className="admin-panel" data-camp-tab="seo">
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
    </div>
  );
}
