"use client";
import { useState, useTransition, type ChangeEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { registerUploadedMediaAction, type ActionState } from "@/app/admin/actions";
import {
  publishAboutUsAction,
  saveAboutUsDraftAction
} from "@/app/admin/about-us-actions";
import {
  ALLOWED_IMAGE_TYPES,
  convertToCleanWebP,
  describeImageFile
} from "@/lib/media/client-webp";
import type { AboutSection } from "@/lib/content/about-us";
import type { HeadingStyle } from "@/lib/admin/page-blocks";
import { RichTextEditor } from "@/components/admin/rich-text-editor";

export type AboutEditorSection = AboutSection & {
  previewUrl?: string;
};

export function AboutUsEditor({
  initialSections
}: {
  initialSections: AboutEditorSection[];
}) {
  const router = useRouter();
  const [sections, setSections] = useState<AboutEditorSection[]>(initialSections);
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [status, setStatus] = useState<ActionState | null>(null);
  const [pending, startTransition] = useTransition();

  function addSection() {
    setSections((prev) => [
      ...prev,
      {
        id: `about-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        heading: "New Section",
        contentHtml: "<p></p>",
        mediaId: null,
        layout: "text-only",
        imageWidth: "medium",
        imageRadius: "md"
      }
    ]);
    setStatus(null);
  }

  function updateSection(id: string, patch: Partial<AboutEditorSection>) {
    setSections((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
    setStatus(null);
  }

  function updateHeadingStyle(id: string, partial: Partial<HeadingStyle> | undefined) {
    setSections((prev) =>
      prev.map((s) => {
        if (s.id !== id) return s;
        return {
          ...s,
          headingStyle: partial === undefined ? undefined : { ...(s.headingStyle ?? {}), ...partial }
        };
      })
    );
    setStatus(null);
  }

  function moveSection(index: number, direction: -1 | 1) {
    const target = index + direction;
    setSections((prev) => {
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
    setStatus(null);
  }

  function removeSection(id: string) {
    setSections((prev) => prev.filter((s) => s.id !== id));
    setStatus(null);
  }

  async function handleImageUpload(sectionId: string, e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      setStatus({ ok: false, message: "Choose a JPG, JPEG, PNG, or WebP image." });
      return;
    }

    setUploadingId(sectionId);
    setStatus(null);
    try {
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

      const alt = describeImageFile(file.name) || "About Us section photograph";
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

      updateSection(sectionId, {
        mediaId: id,
        previewUrl: URL.createObjectURL(blob),
        layout: sections.find((s) => s.id === sectionId)?.layout === "text-only"
          ? "image-right"
          : sections.find((s) => s.id === sectionId)?.layout ?? "image-right"
      });
      setStatus({
        ok: true,
        message: `Image uploaded (${Math.round(blob.size / 1024)} KB WebP). Save Draft or Publish Changes.`
      });
    } catch (err) {
      setStatus({
        ok: false,
        message: err instanceof Error ? err.message : "Image upload failed."
      });
    } finally {
      setUploadingId(null);
    }
  }

  function serialize(): AboutSection[] {
    return sections.map((s) => ({
      id: s.id,
      heading: s.heading.trim(),
      headingStyle: s.headingStyle,
      contentHtml: s.contentHtml,
      mediaId: s.mediaId ?? null,
      layout: s.layout,
      imageWidth: s.imageWidth,
      imageRadius: s.imageRadius
    }));
  }

  function handleSaveDraft() {
    setStatus(null);
    startTransition(async () => {
      const res = await saveAboutUsDraftAction(serialize());
      setStatus(res);
      if (res.ok) router.refresh();
    });
  }

  function handlePublish() {
    if (!window.confirm("Publish these changes live to /about-us?")) return;
    setStatus(null);
    startTransition(async () => {
      const res = await publishAboutUsAction(serialize());
      setStatus(res);
      if (res.ok) router.refresh();
    });
  }

  return (
    <div className="admin-stack" style={{ gap: "1.25rem" }}>
      <section className="admin-panel">
        <div className="admin-panel-head">
          <h2>About Us Page Builder</h2>
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            <button type="button" className="admin-mini-btn" onClick={addSection} disabled={pending}>
              + Add Section
            </button>
            <button type="button" className="admin-mini-btn" onClick={handleSaveDraft} disabled={pending}>
              {pending ? "Saving…" : "Save Draft"}
            </button>
            <Link href="/admin/about-us/preview" target="_blank" className="admin-mini-btn">
              Preview
            </Link>
            <button type="button" className="admin-mini-btn is-primary" onClick={handlePublish} disabled={pending}>
              Publish Changes
            </button>
          </div>
        </div>
        <p className="admin-muted">
          Drafts are completely separate from the live <code>/about-us</code> page until you click <strong>Publish Changes</strong>.
        </p>
        {status && (
          <p className={status.ok ? "admin-success" : "admin-error"} role="status">
            {status.message}
          </p>
        )}
      </section>

      {sections.length === 0 ? (
        <section className="admin-panel">
          <p className="admin-muted">
            No new builder sections added yet. The existing live <code>/about-us</code> page remains active until you add sections and click <strong>Publish Changes</strong>.
          </p>
        </section>
      ) : (
        sections.map((section, idx) => {
          const hs = section.headingStyle ?? {};
          return (
            <section key={section.id} className="admin-panel">
              <div className="admin-panel-head">
                <h2>Section {idx + 1}: {section.heading || "Untitled"}</h2>
                <div style={{ display: "flex", gap: "0.35rem" }}>
                  <button
                    type="button"
                    className="admin-mini-btn"
                    onClick={() => moveSection(idx, -1)}
                    disabled={idx === 0 || pending}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className="admin-mini-btn"
                    onClick={() => moveSection(idx, 1)}
                    disabled={idx === sections.length - 1 || pending}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    className="admin-mini-btn is-danger"
                    onClick={() => removeSection(section.id)}
                    disabled={pending}
                  >
                    Delete
                  </button>
                </div>
              </div>

              <div className="admin-stack" style={{ gap: "1rem" }}>
                <label style={{ display: "flex", flexDirection: "column", gap: "0.35rem", width: "100%" }}>
                  Section Heading
                  <input
                    type="text"
                    maxLength={200}
                    value={section.heading}
                    onChange={(e) => updateSection(section.id, { heading: e.target.value })}
                    style={{ width: "100%" }}
                  />
                </label>

                <div style={{ padding: "0.85rem", borderRadius: "0.5rem", background: "#f4f8f6", border: "1px solid rgba(27,69,53,0.12)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.6rem" }}>
                    <strong>Heading Formatting</strong>
                    <button
                      type="button"
                      className="admin-mini-btn"
                      onClick={() => updateHeadingStyle(section.id, undefined)}
                    >
                      Reset to Default
                    </button>
                  </div>
                  <div className="admin-form-grid">
                    <label>
                      Desktop size (px)
                      <input
                        type="number"
                        min={14}
                        max={72}
                        placeholder="Default"
                        value={hs.fontSizeDesktop ?? ""}
                        onChange={(e) =>
                          updateHeadingStyle(section.id, {
                            fontSizeDesktop: e.target.value ? Number(e.target.value) : undefined
                          })
                        }
                      />
                    </label>
                    <label>
                      Mobile size (px)
                      <input
                        type="number"
                        min={14}
                        max={56}
                        placeholder="Default"
                        value={hs.fontSizeMobile ?? ""}
                        onChange={(e) =>
                          updateHeadingStyle(section.id, {
                            fontSizeMobile: e.target.value ? Number(e.target.value) : undefined
                          })
                        }
                      />
                    </label>
                    <label>
                      Weight
                      <select
                        value={hs.fontWeight ?? ""}
                        onChange={(e) =>
                          updateHeadingStyle(section.id, {
                            fontWeight: (e.target.value || undefined) as HeadingStyle["fontWeight"]
                          })
                        }
                      >
                        <option value="">Default</option>
                        <option value="400">Regular (400)</option>
                        <option value="500">Medium (500)</option>
                        <option value="600">Semibold (600)</option>
                        <option value="700">Bold (700)</option>
                      </select>
                    </label>
                    <label>
                      Alignment
                      <select
                        value={hs.textAlign ?? ""}
                        onChange={(e) =>
                          updateHeadingStyle(section.id, {
                            textAlign: (e.target.value || undefined) as HeadingStyle["textAlign"]
                          })
                        }
                      >
                        <option value="">Default</option>
                        <option value="left">Left</option>
                        <option value="center">Centre</option>
                        <option value="right">Right</option>
                      </select>
                    </label>
                    <label>
                      Colour
                      <input
                        type="color"
                        value={hs.color ?? "#133327"}
                        onChange={(e) => updateHeadingStyle(section.id, { color: e.target.value })}
                        style={{ width: "56px", height: "38px", padding: "2px", cursor: "pointer" }}
                      />
                    </label>
                    <label>
                      Letter spacing (em)
                      <input
                        type="number"
                        min={-0.1}
                        max={0.3}
                        step={0.01}
                        placeholder="0"
                        value={hs.letterSpacing ?? ""}
                        onChange={(e) =>
                          updateHeadingStyle(section.id, {
                            letterSpacing: e.target.value !== "" ? Number(e.target.value) : undefined
                          })
                        }
                      />
                    </label>
                  </div>
                </div>

                <div>
                  <span style={{ display: "block", fontWeight: 600, marginBottom: "0.35rem" }}>
                    Section Content
                  </span>
                  <RichTextEditor
                    value={section.contentHtml}
                    onChange={(html) => updateSection(section.id, { contentHtml: html })}
                  />
                </div>

                <div style={{ padding: "0.85rem", borderRadius: "0.5rem", background: "#fafcfb", border: "1px solid rgba(27,69,53,0.12)" }}>
                  <strong style={{ display: "block", marginBottom: "0.6rem" }}>Image &amp; Layout</strong>
                  <div className="admin-form-grid">
                    <label>
                      Layout / Image position
                      <select
                        value={section.layout}
                        onChange={(e) =>
                          updateSection(section.id, {
                            layout: e.target.value as AboutSection["layout"]
                          })
                        }
                      >
                        <option value="text-only">Text only</option>
                        <option value="image-left">Image left, text right</option>
                        <option value="image-right">Image right, text left</option>
                        <option value="image-top">Image top, text below</option>
                      </select>
                    </label>
                    <label>
                      Image width
                      <select
                        value={section.imageWidth}
                        onChange={(e) =>
                          updateSection(section.id, {
                            imageWidth: e.target.value as AboutSection["imageWidth"]
                          })
                        }
                      >
                        <option value="small">Small</option>
                        <option value="medium">Medium</option>
                        <option value="large">Large</option>
                        <option value="full">Full width</option>
                      </select>
                    </label>
                    <label>
                      Corner rounding
                      <select
                        value={section.imageRadius}
                        onChange={(e) =>
                          updateSection(section.id, {
                            imageRadius: e.target.value as AboutSection["imageRadius"]
                          })
                        }
                      >
                        <option value="none">Square</option>
                        <option value="sm">Small</option>
                        <option value="md">Medium</option>
                        <option value="lg">Large</option>
                      </select>
                    </label>
                  </div>

                  <div style={{ display: "flex", gap: "0.6rem", alignItems: "center", marginTop: "0.75rem", flexWrap: "wrap" }}>
                    <label className="admin-mini-btn camp-file-btn">
                      {uploadingId === section.id
                        ? "Uploading…"
                        : section.mediaId
                          ? "Replace Image"
                          : "Upload Image"}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => handleImageUpload(section.id, e)}
                        disabled={uploadingId !== null || pending}
                        hidden
                      />
                    </label>
                    {section.mediaId && (
                      <button
                        type="button"
                        className="admin-mini-btn is-danger"
                        onClick={() => updateSection(section.id, { mediaId: null, previewUrl: undefined })}
                      >
                        Remove Image
                      </button>
                    )}
                    {section.previewUrl && (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={section.previewUrl}
                        alt={section.heading}
                        style={{ maxHeight: "72px", borderRadius: "0.35rem", border: "1px solid #d5e2db" }}
                      />
                    )}
                  </div>
                </div>
              </div>
            </section>
          );
        })
      )}
    </div>
  );
}
