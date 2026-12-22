"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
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
  if (!ctx) throw new Error("Canvas unsupported.");
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  let quality = 0.82;
  let blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/webp", quality));
  while (blob && blob.size > 400_000 && quality > 0.48) {
    quality -= 0.1;
    blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/webp", quality));
  }
  if (!blob) throw new Error("WebP conversion failed.");
  return { blob, width, height };
}

export function MediaManager({ items }: { items: MediaLibraryRow[] }) {
  const router = useRouter();
  const [alt, setAlt] = useState("");
  const [credit, setCredit] = useState("");
  const [author, setAuthor] = useState("");
  const [license, setLicense] = useState("");
  const [illustrative, setIllustrative] = useState(false);
  const [consent, setConsent] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [pending, startTransition] = useTransition();

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!file) {
      setMsg({ ok: false, text: "Choose an image file first." });
      return;
    }
    if (alt.trim().length < 2) {
      setMsg({ ok: false, text: "Enter alt text describing the photo." });
      return;
    }

    setUploading(true);
    setMsg(null);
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
        const body = await urlRes.json().catch(() => ({}));
        throw new Error(body.message || "Could not prepare upload URL.");
      }
      const { id, path, token } = (await urlRes.json()) as {
        id: string;
        path: string;
        token: string;
      };

      const supabase = createSupabaseBrowserClient();
      const { error: upErr } = await supabase.storage
        .from("camp-media")
        .uploadToSignedUrl(path, token, blob, { contentType: "image/webp" });
      if (upErr) throw upErr;

      const reg = await registerUploadedMediaAction({
        id,
        path,
        alt: alt.trim(),
        credit: credit.trim(),
        author: author.trim(),
        license: license.trim(),
        width,
        height,
        illustrative,
        consent_confirmed: consent
      });
      if (!reg.ok) throw new Error(reg.message);

      setFile(null);
      setAlt("");
      setCredit("");
      setAuthor("");
      setLicense("");
      setIllustrative(false);
      setConsent(false);
      setMsg({ ok: true, text: `Uploaded (${Math.round(blob.size / 1024)} KB WebP, metadata stripped).` });
      router.refresh();
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : "Upload failed." });
    } finally {
      setUploading(false);
    }
  }

  const toggleConsent = (item: MediaLibraryRow) => {
    startTransition(async () => {
      const res = await updateMediaMetaAction({
        id: item.id,
        alt: item.alt,
        credit: item.credit,
        author: item.author,
        license: item.license,
        illustrative: item.illustrative,
        consent_confirmed: !item.consent_confirmed
      });
      setMsg({ ok: res.ok, text: res.message });
      router.refresh();
    });
  };

  const handleDelete = (item: MediaLibraryRow) => {
    if (!window.confirm(`Remove "${item.alt}" from the library?`)) return;
    startTransition(async () => {
      const res = await deleteUnusedMediaAction(item.id);
      setMsg({ ok: res.ok, text: res.message });
      router.refresh();
    });
  };

  return (
    <div className="admin-stack">
      <form onSubmit={handleUpload} className="admin-panel">
        <h2>Upload photo</h2>
        <p className="admin-muted">
          Photos are resized to WebP (max 2000 px, under 400 KB) and location metadata is stripped in your browser before uploading.
        </p>

        <div className="admin-form-grid">
          <label className="admin-full">
            Image file
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              required
            />
          </label>
          <label className="admin-full">
            Alt text (required)
            <input value={alt} onChange={(e) => setAlt(e.target.value)} required maxLength={300} placeholder="Describe what is in the photo" />
          </label>
          <label>
            Credit label
            <input value={credit} onChange={(e) => setCredit(e.target.value)} maxLength={300} />
          </label>
          <label>
            Author / photographer
            <input value={author} onChange={(e) => setAuthor(e.target.value)} maxLength={200} />
          </label>
          <label>
            Licence
            <input value={license} onChange={(e) => setLicense(e.target.value)} maxLength={120} placeholder="e.g. Owned by Leaders Eco Tours" />
          </label>
        </div>

        <div className="admin-checks">
          <label>
            <input type="checkbox" checked={illustrative} onChange={(e) => setIllustrative(e.target.checked)} />
            <span>Mark as illustrative landscape (not our own camp)</span>
          </label>
          <label>
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            <span>Consent confirmed (required before publishing — written parental consent for any identifiable child)</span>
          </label>
        </div>

        {msg && (
          <p className={msg.ok ? "admin-success" : "admin-error"} role="status">
            {msg.text}
          </p>
        )}

        <div className="admin-form-actions">
          <button type="submit" className="button" disabled={uploading}>
            {uploading ? "Converting & uploading…" : "Upload WebP photo"}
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
                  {item.consent_confirmed ? "Consent confirmed" : "Hidden (no consent)"}
                </span>
                {item.illustrative && <span className="admin-stage-tag">Illustrative</span>}
              </div>
              <div className="admin-media-actions">
                <button
                  type="button"
                  className="admin-mini-btn"
                  onClick={() => toggleConsent(item)}
                  disabled={pending}
                >
                  {item.consent_confirmed ? "Revoke consent" : "Confirm consent"}
                </button>
                <button
                  type="button"
                  className="admin-mini-btn is-danger"
                  onClick={() => handleDelete(item)}
                  disabled={pending}
                >
                  Delete
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
