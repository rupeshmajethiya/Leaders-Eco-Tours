"use client";
import { useState, type ChangeEvent } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { registerUploadedMediaAction } from "@/app/admin/actions";
import {
  ALLOWED_IMAGE_TYPES,
  convertToCleanWebP,
  describeImageFile
} from "@/lib/media/client-webp";

export type AdminMediaItem = {
  id: string;
  alt: string;
  url: string;
  consent_confirmed: boolean;
};

export function InlineImageUpload({
  label,
  selectedId,
  media,
  onMediaUploaded,
  onSelect,
  onClear
}: {
  label: string;
  selectedId: string;
  media: AdminMediaItem[];
  onMediaUploaded: (item: AdminMediaItem) => void;
  onSelect: (id: string) => void;
  onClear?: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  const selected = media.find((m) => m.id === selectedId) ?? null;

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      setStatus({ ok: false, text: "Choose a JPEG, PNG, or WebP image." });
      return;
    }

    setBusy(true);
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
        consent_confirmed: consent
      });
      if (!reg.ok) throw new Error(reg.message);

      const previewUrl = URL.createObjectURL(blob);
      const newItem: AdminMediaItem = {
        id,
        alt,
        url: previewUrl,
        consent_confirmed: consent
      };
      onMediaUploaded(newItem);
      onSelect(id);
      setStatus({
        ok: true,
        text: `Uploaded (${Math.round(blob.size / 1024)} KB WebP).${
          consent ? "" : " Confirm consent in Media before it shows publicly."
        }`
      });
    } catch (err) {
      setStatus({
        ok: false,
        text: err instanceof Error ? err.message : "Image upload failed."
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="camp-admin-img-field">
      <span className="admin-field-label">{label}</span>

      <div className="camp-admin-img-row">
        <div className="camp-admin-img-preview">
          {selected?.url ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img src={selected.url} alt={selected.alt} />
          ) : (
            <span>No image</span>
          )}
        </div>

        <div className="camp-admin-img-controls">
          <select
            value={selectedId}
            onChange={(e) => onSelect(e.target.value)}
            aria-label={label}
          >
            <option value="">None selected</option>
            {media.map((m) => (
              <option key={m.id} value={m.id}>
                {m.alt}
                {m.consent_confirmed ? "" : " (hidden — no consent)"}
              </option>
            ))}
          </select>

          <label className="camp-admin-inline-check">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
            />
            <span>No identifiable children / written consent on file</span>
          </label>

          <div className="camp-admin-img-btns">
            <label className="admin-mini-btn camp-file-btn">
              {busy ? "Compressing & uploading…" : "Upload new photo"}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                disabled={busy}
                hidden
              />
            </label>
            {selectedId && onClear && (
              <button
                type="button"
                className="admin-mini-btn"
                onClick={onClear}
              >
                Remove
              </button>
            )}
          </div>
          {status && (
            <p className={status.ok ? "admin-muted" : "admin-error"}>{status.text}</p>
          )}
        </div>
      </div>
    </div>
  );
}
