"use client";
import { useState, useTransition, type FormEvent, type DragEvent } from "react";
import { useRouter } from "next/navigation";
import type { getAdminCopy } from "@/lib/content";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import {
  deleteUnusedMediaAction,
  registerUploadedMediaAction,
  updateMediaMetaAction
} from "@/app/admin/actions";

export type MediaLibraryRow = {
  id: string;
  path: string;
  previewUrl: string;
  alt: string;
  credit: string;
  author: string;
  license: string;
  illustrative: boolean;
  consent_confirmed: boolean;
  width: number | null;
  height: number | null;
};

type QueuedPhoto = {
  key: string;
  file: File;
  alt: string;
  consent: boolean;
};

type MediaCopy = Awaited<ReturnType<typeof getAdminCopy>>["media"];

const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

/**
 * Resizes an image in the browser (longest side max 2000px), redraws onto a
 * clean canvas (stripping EXIF/location metadata), and encodes as WebP aiming < 400 KB.
 */
async function convertToCleanWebP(file: File): Promise<{ blob: Blob; width: number; height: number }> {
  const bitmap = await createImageBitmap(file);
  const maxSide = 2000;
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close();
    throw new Error("Canvas unsupported.");
  }
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  let quality = 0.82;
  let blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", quality));
  while (blob && blob.size > 400_000 && quality > 0.48) {
    quality -= 0.1;
    blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", quality));
  }
  if (!blob) throw new Error("WebP conversion failed.");
  return { blob, width, height };
}

function describeFile(fileName: string): string {
  return fileName.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim().slice(0, 300);
}

export function MediaManager({
  items,
  copy
}: {
  items: MediaLibraryRow[];
  copy: MediaCopy;
}) {
  const router = useRouter();
  const [credit, setCredit] = useState("");
  const [author, setAuthor] = useState("");
  const [license, setLicense] = useState("");
  const [illustrative, setIllustrative] = useState(false);
  const [queue, setQueue] = useState<QueuedPhoto[]>([]);
  const [dragging, setDragging] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [pending, startTransition] = useTransition();

  function addFiles(files: FileList | File[]) {
    const incoming = Array.from(files);
    const invalid = incoming.filter((file) => !IMAGE_TYPES.has(file.type));
    const valid = incoming.filter((file) => IMAGE_TYPES.has(file.type));

    if (valid.length) {
      setQueue((current) => [
        ...current,
        ...valid.map((file) => ({
          key: crypto.randomUUID(),
          file,
          alt: describeFile(file.name),
          consent: false
        }))
      ]);
    }

    setMsg(
      invalid.length
        ? { ok: false, text: copy.invalidFiles + invalid.map((file) => file.name).join(", ") }
        : null
    );
  }

  function handleDragOver(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragging(true);
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragging(false);
    addFiles(event.dataTransfer.files);
  }

  async function handleUpload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!queue.length) {
      setMsg({ ok: false, text: copy.chooseImage });
      return;
    }
    if (queue.some((photo) => photo.alt.trim().length < 2)) {
      setMsg({ ok: false, text: copy.altRequired });
      return;
    }

    setUploading(true);
    setMsg(null);
    const completed: string[] = [];
    const failures: string[] = [];

    for (const photo of queue) {
      try {
        const { blob, width, height } = await convertToCleanWebP(photo.file);
        const urlRes = await fetch("/api/admin/media/upload-url", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            filename: photo.file.name.replace(/\.[^.]+$/, "") + ".webp",
            contentType: "image/webp",
            sizeBytes: blob.size
          })
        });
        if (!urlRes.ok) {
          const body = (await urlRes.json()) as { message?: string };
          throw new Error(body.message || copy.prepareUploadFailed);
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

        const result = await registerUploadedMediaAction({
          id,
          path,
          alt: photo.alt.trim(),
          credit: credit.trim(),
          author: author.trim(),
          license: license.trim(),
          width,
          height,
          illustrative,
          consent_confirmed: photo.consent
        });
        if (!result.ok) throw new Error(result.message);
        completed.push(photo.key);
      } catch (error) {
        failures.push(
          `${photo.file.name}: ${error instanceof Error ? error.message : copy.uploadFailed}`
        );
      }
    }

    setQueue((current) => current.filter((photo) => !completed.includes(photo.key)));
    setUploading(false);
    if (completed.length) router.refresh();

    if (failures.length && completed.length) {
      setMsg({
        ok: false,
        text: `${
          completed.length === 1
            ? copy.uploadPartialOne
            : copy.uploadPartialMany.replace("{count}", String(completed.length))
        } ${failures.join("; ")}`
      });
    } else if (failures.length) {
      setMsg({ ok: false, text: `${copy.uploadNothing} ${failures.join("; ")}` });
    } else {
      setMsg({
        ok: true,
        text:
          completed.length === 1
            ? copy.uploadSuccessOne
            : copy.uploadSuccessMany.replace("{count}", String(completed.length))
      });
    }
  }

  function updateQueuedPhoto(key: string, patch: Partial<QueuedPhoto>) {
    setQueue((current) =>
      current.map((photo) => (photo.key === key ? { ...photo, ...patch } : photo))
    );
  }

  const toggleConsent = (item: MediaLibraryRow) => {
    startTransition(async () => {
      const result = await updateMediaMetaAction({
        id: item.id,
        alt: item.alt,
        credit: item.credit,
        author: item.author,
        license: item.license,
        illustrative: item.illustrative,
        consent_confirmed: !item.consent_confirmed
      });
      setMsg({ ok: result.ok, text: result.message });
      router.refresh();
    });
  };

  const handleDelete = (item: MediaLibraryRow) => {
    if (!window.confirm(`Remove "${item.alt}" from the library?`)) return;
    startTransition(async () => {
      const result = await deleteUnusedMediaAction(item.id);
      setMsg({ ok: result.ok, text: result.message });
      router.refresh();
    });
  };

  return (
    <div className="admin-stack">
      <form onSubmit={handleUpload} className="admin-panel">
        <h2>{copy.uploadHeading}</h2>
        <p className="admin-muted">{copy.uploadInstructions}</p>

        <label
          className={`admin-dropzone${dragging ? " is-dragging" : ""}`}
          onDragOver={handleDragOver}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
        >
          <input
            className="admin-dropzone-input"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            disabled={uploading}
            onChange={(event) => {
              if (event.target.files) addFiles(event.target.files);
              event.target.value = "";
            }}
          />
          <strong>{copy.dropPrompt}</strong>
          <span>{copy.dropHint}</span>
          {!!queue.length && (
            <span>{copy.queuedHeading}: {queue.length}</span>
          )}
        </label>

        {!!queue.length && (
          <div className="admin-upload-list">
            {queue.map((photo) => (
              <article className="admin-upload-item" key={photo.key}>
                <div className="admin-upload-item-head">
                  <strong>{photo.file.name}</strong>
                  <button
                    className="admin-mini-btn is-danger"
                    type="button"
                    onClick={() => setQueue((current) => current.filter((item) => item.key !== photo.key))}
                    disabled={uploading}
                  >
                    {copy.removeImage}
                  </button>
                </div>
                <label>
                  {copy.altLabel}
                  <input
                    value={photo.alt}
                    onChange={(event) => updateQueuedPhoto(photo.key, { alt: event.target.value })}
                    maxLength={300}
                    required
                    disabled={uploading}
                  />
                </label>
                <label className="admin-upload-consent">
                  <input
                    type="checkbox"
                    checked={photo.consent}
                    onChange={(event) => updateQueuedPhoto(photo.key, { consent: event.target.checked })}
                    disabled={uploading}
                  />
                  <span>{copy.consentLabel}</span>
                </label>
              </article>
            ))}
          </div>
        )}

        <div className="admin-form-grid">
          <label>
            {copy.creditLabel}
            <input value={credit} onChange={(event) => setCredit(event.target.value)} maxLength={300} disabled={uploading} />
          </label>
          <label>
            {copy.authorLabel}
            <input value={author} onChange={(event) => setAuthor(event.target.value)} maxLength={200} disabled={uploading} />
          </label>
          <label className="admin-full">
            {copy.licenseLabel}
            <input
              value={license}
              onChange={(event) => setLicense(event.target.value)}
              maxLength={120}
              placeholder={copy.licensePlaceholder}
              disabled={uploading}
            />
          </label>
        </div>

        <div className="admin-checks">
          <label>
            <input
              type="checkbox"
              checked={illustrative}
              onChange={(event) => setIllustrative(event.target.checked)}
              disabled={uploading}
            />
            <span>{copy.illustrativeLabel}</span>
          </label>
          <p className="admin-muted">{copy.consentNotice}</p>
        </div>

        {msg && (
          <p className={msg.ok ? "admin-success" : "admin-error"} role="status" aria-live="polite">
            {msg.text}
          </p>
        )}

        <div className="admin-form-actions">
          <button type="submit" className="button" disabled={uploading || !queue.length}>
            {uploading ? copy.uploadingButton : copy.uploadButton}
          </button>
        </div>
      </form>

      <div className="admin-media-grid">
        {items.map((item) => (
          <article key={item.id} className="admin-media-card">
            <div className="admin-media-thumb">
              {item.previewUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={item.previewUrl} alt={item.alt} />
              ) : (
                <span className="admin-muted">No preview</span>
              )}
            </div>
            <div className="admin-media-meta">
              <strong>{item.alt}</strong>
              <span className="admin-muted">{item.credit || item.author || item.path}</span>
              <div className="admin-media-badges">
                <span className={item.consent_confirmed ? "admin-status-pill is-published" : "admin-status-pill is-draft"}>
                  {item.consent_confirmed ? copy.consentConfirmed : copy.noConsent}
                </span>
                {item.illustrative && <span className="admin-stage-tag">{copy.illustrativeBadge}</span>}
              </div>
              <div className="admin-media-actions">
                <button
                  type="button"
                  className="admin-mini-btn"
                  onClick={() => toggleConsent(item)}
                  disabled={pending}
                >
                  {item.consent_confirmed ? copy.revokeConsent : copy.confirmConsent}
                </button>
                <button
                  type="button"
                  className="admin-mini-btn is-danger"
                  onClick={() => handleDelete(item)}
                  disabled={pending}
                >
                  {copy.delete}
                </button>
              </div>
            </div>
          </article>
        ))}
        {!items.length && <p className="admin-muted">{copy.emptyLibrary}</p>}
      </div>
    </div>
  );
}
