"use client";
import { useState, useTransition, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import {
  registerUploadedMediaAction,
  saveHeroCarouselAction,
  type ActionState
} from "@/app/admin/actions";
import {
  ALLOWED_IMAGE_TYPES,
  convertToCleanWebP,
  describeImageFile
} from "@/lib/media/client-webp";

export type AdminHeroSlide = {
  id: string;
  mediaId: string;
  alt: string;
  enabled: boolean;
  sortOrder: number;
  previewUrl: string;
};

export function HeroCarouselSetting({
  initialSlides
}: {
  initialSlides: AdminHeroSlide[];
}) {
  const router = useRouter();
  const [slides, setSlides] = useState<AdminHeroSlide[]>(initialSlides);
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [status, setStatus] = useState<ActionState | null>(null);
  const [pending, startTransition] = useTransition();

  async function uploadWebP(file: File) {
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      throw new Error("Choose a JPG, JPEG, PNG, or WebP image.");
    }
    const { blob, width, height } = await convertToCleanWebP(file);
    const urlRes = await fetch("/api/admin/media/upload-url", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        filename: file.name.replace(/\.[^.]+$/, "") + ".webp",
        contentType: "image/webp",
        sizeBytes: blob.size
      })
    });
    if (!urlRes.ok) {
      const body = (await urlRes.json()) as { message?: string };
      throw new Error(body.message || "Could not prepare upload.");
    }
    const { id, path, token } = (await urlRes.json()) as {
      id: string;
      path: string;
      token: string;
    };

    const supabase = createSupabaseBrowserClient();
    const { error: uploadError } = await supabase.storage
      .from("camp-media")
      .uploadToSignedUrl(path, token, blob, { contentType: "image/webp" });
    if (uploadError) throw uploadError;

    const alt = describeImageFile(file.name) || "Leaders Eco Tours adventure photograph";
    const reg = await registerUploadedMediaAction({
      id,
      path,
      alt,
      credit: "",
      author: "",
      license: "",
      width,
      height,
      illustrative: false,
      consent_confirmed: true
    });
    if (!reg.ok) throw new Error(reg.message);

    return {
      mediaId: id,
      alt,
      previewUrl: URL.createObjectURL(blob),
      sizeKb: Math.round(blob.size / 1024)
    };
  }

  async function handleAddPhoto(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadingId("new");
    setStatus(null);
    try {
      const uploaded = await uploadWebP(file);
      setSlides((prev) => [
        ...prev,
        {
          id: `slide-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          mediaId: uploaded.mediaId,
          alt: uploaded.alt,
          enabled: true,
          sortOrder: prev.length,
          previewUrl: uploaded.previewUrl
        }
      ]);
      setStatus({
        ok: true,
        message: `Photo uploaded (${uploaded.sizeKb} KB WebP). Click Save & Publish to update the homepage.`
      });
    } catch (err) {
      setStatus({
        ok: false,
        message: err instanceof Error ? err.message : "Upload failed."
      });
    } finally {
      setUploadingId(null);
    }
  }

  async function handleReplacePhoto(slideId: string, e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadingId(slideId);
    setStatus(null);
    try {
      const uploaded = await uploadWebP(file);
      setSlides((prev) =>
        prev.map((s) =>
          s.id === slideId
            ? {
                ...s,
                mediaId: uploaded.mediaId,
                alt: s.alt || uploaded.alt,
                previewUrl: uploaded.previewUrl
              }
            : s
        )
      );
      setStatus({
        ok: true,
        message: `Photo replaced (${uploaded.sizeKb} KB WebP). Click Save & Publish to update the homepage.`
      });
    } catch (err) {
      setStatus({
        ok: false,
        message: err instanceof Error ? err.message : "Replace failed."
      });
    } finally {
      setUploadingId(null);
    }
  }

  function moveSlide(index: number, direction: -1 | 1) {
    const target = index + direction;
    setSlides((prev) => {
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next.map((s, idx) => ({ ...s, sortOrder: idx }));
    });
    setStatus(null);
  }

  function toggleEnabled(slideId: string) {
    setSlides((prev) =>
      prev.map((s) => (s.id === slideId ? { ...s, enabled: !s.enabled } : s))
    );
    setStatus(null);
  }

  function removeSlide(slideId: string) {
    setSlides((prev) =>
      prev
        .filter((s) => s.id !== slideId)
        .map((s, idx) => ({ ...s, sortOrder: idx }))
    );
    setStatus(null);
  }

  function handleSave() {
    setStatus(null);
    startTransition(async () => {
      try {
        const res = await saveHeroCarouselAction({
          slides: slides.map((s, idx) => ({
            id: s.id,
            mediaId: s.mediaId,
            alt: s.alt.trim(),
            enabled: s.enabled,
            sortOrder: idx
          }))
        });
        setStatus(res);
        if (res.ok) router.refresh();
      } catch (err) {
        setStatus({
          ok: false,
          message: err instanceof Error ? err.message : "Could not save carousel."
        });
      }
    });
  }

  return (
    <section className="admin-panel" id="section-hero-carousel">
      <div className="admin-panel-head">
        <h2>Homepage Photo Carousel</h2>
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          <label className="admin-mini-btn camp-file-btn">
            {uploadingId === "new" ? "Uploading…" : "+ Add Photo"}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleAddPhoto}
              disabled={uploadingId !== null || pending || slides.length >= 20}
              hidden
            />
          </label>
          <button
            type="button"
            className="admin-mini-btn is-primary"
            onClick={handleSave}
            disabled={uploadingId !== null || pending}
          >
            {pending ? "Saving…" : "Save & Publish"}
          </button>
        </div>
      </div>

      <p className="admin-muted">
        Manage landscape photographs shown in the homepage hero carousel. Only enabled photos appear on the homepage, in the order listed below. Images are automatically converted to WebP for fast loading.
      </p>

      {slides.length === 0 ? (
        <p className="admin-muted">
          No carousel photos added yet. Click <strong>+ Add Photo</strong> to upload your first photograph.
        </p>
      ) : (
        <div className="admin-stack" style={{ gap: "0.85rem" }}>
          {slides.map((slide, idx) => (
            <div
              key={slide.id}
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "0.9rem",
                alignItems: "center",
                padding: "0.75rem",
                borderRadius: "0.5rem",
                border: "1px solid rgba(27, 69, 53, 0.16)",
                background: slide.enabled ? "#fafcfb" : "#f1f2f1",
                opacity: slide.enabled ? 1 : 0.72
              }}
            >
              <div
                style={{
                  width: "160px",
                  aspectRatio: "16 / 9",
                  borderRadius: "0.35rem",
                  overflow: "hidden",
                  background: "#e2ebe6",
                  flexShrink: 0
                }}
              >
                {slide.previewUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={slide.previewUrl}
                    alt={slide.alt || `Slide ${idx + 1}`}
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  />
                ) : null}
              </div>

              <div style={{ flex: "1 1 220px", minWidth: 0, display: "flex", flexDirection: "column", gap: "0.45rem" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <strong>Slide {idx + 1}</strong>
                  <span className="admin-muted" style={{ fontSize: "0.82rem" }}>
                    {slide.enabled ? "Enabled" : "Disabled"}
                  </span>
                </div>
                <label style={{ display: "flex", flexDirection: "column", gap: "0.2rem", fontSize: "0.85rem" }}>
                  Alt text
                  <input
                    type="text"
                    maxLength={300}
                    value={slide.alt}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSlides((prev) =>
                        prev.map((s) => (s.id === slide.id ? { ...s, alt: val } : s))
                      );
                      setStatus(null);
                    }}
                    placeholder="Describe this photograph"
                    style={{ width: "100%" }}
                  />
                </label>
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem", alignItems: "center" }}>
                <label className="admin-mini-btn camp-file-btn">
                  {uploadingId === slide.id ? "Replacing…" : "Replace"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => handleReplacePhoto(slide.id, e)}
                    disabled={uploadingId !== null || pending}
                    hidden
                  />
                </label>
                <button
                  type="button"
                  className="admin-mini-btn"
                  onClick={() => toggleEnabled(slide.id)}
                  disabled={pending}
                >
                  {slide.enabled ? "Disable" : "Enable"}
                </button>
                <button
                  type="button"
                  className="admin-mini-btn"
                  aria-label={`Move slide ${idx + 1} up`}
                  onClick={() => moveSlide(idx, -1)}
                  disabled={idx === 0 || pending}
                >
                  ↑
                </button>
                <button
                  type="button"
                  className="admin-mini-btn"
                  aria-label={`Move slide ${idx + 1} down`}
                  onClick={() => moveSlide(idx, 1)}
                  disabled={idx === slides.length - 1 || pending}
                >
                  ↓
                </button>
                <button
                  type="button"
                  className="admin-mini-btn is-danger"
                  onClick={() => removeSlide(slide.id)}
                  disabled={pending}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {status && (
        <p className={status.ok ? "admin-success" : "admin-error"} role="status">
          {status.message}
        </p>
      )}
    </section>
  );
}
