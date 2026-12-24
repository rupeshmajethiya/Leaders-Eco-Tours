"use client";
import { useState, type ChangeEvent } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { registerUploadedMediaAction } from "@/app/admin/actions";
import {
  ALLOWED_IMAGE_TYPES,
  convertToCleanWebP,
  describeImageFile
} from "@/lib/media/client-webp";
import type { AdminMediaItem } from "@/components/admin/inline-image-upload";

export function CampGalleryManager({
  galleryIds,
  captions,
  coverId,
  media,
  onMediaUploaded,
  onChange
}: {
  galleryIds: string[];
  captions: Record<string, string>;
  coverId: string;
  media: AdminMediaItem[];
  onMediaUploaded: (items: AdminMediaItem[]) => void;
  onChange: (next: {
    gallery_media_ids: string[];
    gallery_captions: Record<string, string>;
    gallery_cover_media_id: string;
  }) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);

  async function handleMultiUpload(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length === 0) return;

    const validFiles = files.filter((f) => ALLOWED_IMAGE_TYPES.has(f.type));
    if (validFiles.length === 0) {
      setStatus({ ok: false, text: "Choose JPEG, PNG, or WebP images." });
      return;
    }

    setUploading(true);
    setStatus(null);

    const supabase = createSupabaseBrowserClient();
    const uploadedItems: AdminMediaItem[] = [];
    const failedNames: string[] = [];

    for (const file of validFiles) {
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
        if (!urlRes.ok) throw new Error("Upload URL failed");
        const { id, path, token } = (await urlRes.json()) as {
          id: string;
          path: string;
          token: string;
        };

        const { error: uploadError } = await supabase.storage
          .from("camp-media")
          .uploadToSignedUrl(path, token, blob, { contentType: "image/webp" });
        if (uploadError) throw uploadError;

        const alt = describeImageFile(file.name) || "Camp photo";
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

        uploadedItems.push({
          id,
          alt,
          url: URL.createObjectURL(blob),
          consent_confirmed: true
        });
      } catch {
        failedNames.push(file.name);
      }
    }

    if (uploadedItems.length > 0) {
      onMediaUploaded(uploadedItems);
      const newIds = uploadedItems
        .map((item) => item.id)
        .filter((id) => !galleryIds.includes(id));
      const mergedIds = [...galleryIds, ...newIds];
      const nextCover = coverId && mergedIds.includes(coverId) ? coverId : mergedIds[0] ?? "";
      onChange({
        gallery_media_ids: mergedIds,
        gallery_captions: captions,
        gallery_cover_media_id: nextCover
      });
    }

    if (failedNames.length === 0) {
      setStatus({
        ok: true,
        text: `Uploaded ${uploadedItems.length} ${uploadedItems.length === 1 ? "photo" : "photos"} (converted to WebP). Click Save camp to publish.`
      });
    } else if (uploadedItems.length > 0) {
      setStatus({
        ok: false,
        text: `Uploaded ${uploadedItems.length}, failed: ${failedNames.join(", ")}.`
      });
    } else {
      setStatus({
        ok: false,
        text: `Could not upload: ${failedNames.join(", ")}.`
      });
    }

    setUploading(false);
  }

  function movePhoto(fromIdx: number, toIdx: number) {
    if (fromIdx === toIdx || toIdx < 0 || toIdx >= galleryIds.length) return;
    const next = [...galleryIds];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    onChange({
      gallery_media_ids: next,
      gallery_captions: captions,
      gallery_cover_media_id: coverId
    });
  }

  function removePhoto(id: string) {
    const nextIds = galleryIds.filter((gid) => gid !== id);
    const nextCaptions = { ...captions };
    delete nextCaptions[id];
    const nextCover =
      coverId === id ? nextIds[0] ?? "" : coverId;
    onChange({
      gallery_media_ids: nextIds,
      gallery_captions: nextCaptions,
      gallery_cover_media_id: nextCover
    });
  }

  function updateCaption(id: string, value: string) {
    onChange({
      gallery_media_ids: galleryIds,
      gallery_captions: { ...captions, [id]: value },
      gallery_cover_media_id: coverId
    });
  }

  function setCover(id: string) {
    onChange({
      gallery_media_ids: galleryIds,
      gallery_captions: captions,
      gallery_cover_media_id: id
    });
  }

  const effectiveCover = coverId && galleryIds.includes(coverId) ? coverId : galleryIds[0] ?? "";

  return (
    <div className="camp-admin-gallery-block">
      <div className="camp-admin-gallery-head">
        <div>
          <span className="admin-field-label">Camp Photo Gallery</span>
          <p className="admin-muted">
            Upload multiple photos at once, drag cards to reorder, add optional captions, and choose a cover photo. The &ldquo;Camp Photos&rdquo; pop-up button hides automatically when this gallery is empty.
          </p>
        </div>
        <label className="admin-mini-btn is-primary camp-file-btn">
          {uploading ? "Uploading…" : "+ Upload Photos"}
          <input
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
            onChange={handleMultiUpload}
            disabled={uploading}
            hidden
          />
        </label>
      </div>

      {status && (
        <p className={status.ok ? "admin-success" : "admin-error"} role="status">
          {status.text}
        </p>
      )}

      {galleryIds.length === 0 ? (
        <div className="camp-admin-pdf-empty">
          <p className="admin-muted">
            No gallery photos uploaded for this camp yet.
          </p>
        </div>
      ) : (
        <ul className="camp-admin-gallery-list">
          {galleryIds.map((id, idx) => {
            const m = media.find((x) => x.id === id);
            const isCover = id === effectiveCover;
            const classes = [
              "camp-admin-gallery-item",
              dragIndex === idx ? "is-dragging" : "",
              dropIndex === idx && dragIndex !== null && dragIndex !== idx ? "is-drop-target" : ""
            ]
              .filter(Boolean)
              .join(" ");

            return (
              <li
                key={id}
                className={classes}
                draggable
                onDragStart={(e) => {
                  setDragIndex(idx);
                  e.dataTransfer.effectAllowed = "move";
                  e.dataTransfer.setData("text/plain", String(idx));
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = "move";
                  if (dropIndex !== idx) setDropIndex(idx);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const fromRaw = e.dataTransfer.getData("text/plain");
                  const fromIdx = dragIndex ?? (fromRaw !== "" ? Number(fromRaw) : null);
                  if (fromIdx !== null && Number.isInteger(fromIdx)) {
                    movePhoto(fromIdx, idx);
                  }
                  setDragIndex(null);
                  setDropIndex(null);
                }}
                onDragEnd={() => {
                  setDragIndex(null);
                  setDropIndex(null);
                }}
              >
                <div className="camp-admin-gallery-thumb-wrap">
                  {m?.url ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img src={m.url} alt={m.alt} />
                  ) : (
                    <div className="camp-admin-img-miss">Missing</div>
                  )}
                  {isCover && <span className="camp-admin-cover-badge">Cover</span>}
                </div>

                <input
                  type="text"
                  maxLength={300}
                  value={captions[id] ?? ""}
                  onChange={(e) => updateCaption(id, e.target.value)}
                  placeholder="Optional caption…"
                  aria-label={`Caption for photo ${idx + 1}`}
                  className="camp-admin-caption-input"
                />

                <div className="camp-admin-gallery-actions">
                  <button
                    type="button"
                    className="admin-mini-btn"
                    disabled={idx === 0}
                    onClick={() => movePhoto(idx, idx - 1)}
                    aria-label="Move photo left"
                  >
                    ←
                  </button>
                  <button
                    type="button"
                    className="admin-mini-btn"
                    disabled={idx === galleryIds.length - 1}
                    onClick={() => movePhoto(idx, idx + 1)}
                    aria-label="Move photo right"
                  >
                    →
                  </button>
                  {!isCover && (
                    <button
                      type="button"
                      className="admin-mini-btn"
                      onClick={() => setCover(id)}
                    >
                      Set cover
                    </button>
                  )}
                  <button
                    type="button"
                    className="admin-mini-btn is-danger"
                    onClick={() => removePhoto(id)}
                  >
                    Delete
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
