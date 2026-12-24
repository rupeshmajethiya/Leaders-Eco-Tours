"use client";
import { useState, useTransition, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import {
  registerUploadedMediaAction,
  saveHeroBackgroundImageAction,
  type ActionState
} from "@/app/admin/actions";
import {
  ALLOWED_IMAGE_TYPES,
  convertToCleanWebP,
  describeImageFile
} from "@/lib/media/client-webp";

export function HeroImageSetting({
  initialMediaId,
  initialImageUrl,
  defaultImageUrl
}: {
  initialMediaId: string | null;
  initialImageUrl: string;
  defaultImageUrl: string;
}) {
  const router = useRouter();
  const [mediaId, setMediaId] = useState<string | null>(initialMediaId);
  const [previewUrl, setPreviewUrl] = useState<string>(initialImageUrl || defaultImageUrl);
  const [uploading, setUploading] = useState(false);
  const [status, setStatus] = useState<ActionState | null>(null);
  const [pending, startTransition] = useTransition();

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      setStatus({ ok: false, message: "Choose a JPG, JPEG, PNG, or WebP image." });
      return;
    }

    setUploading(true);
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

      const alt = describeImageFile(file.name) || "Homepage hero background image";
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

      setMediaId(id);
      setPreviewUrl(URL.createObjectURL(blob));
      setStatus({
        ok: true,
        message: `Preview updated (${Math.round(blob.size / 1024)} KB WebP). Click Save Changes to publish.`
      });
    } catch (err) {
      setStatus({
        ok: false,
        message: err instanceof Error ? err.message : "Image upload failed."
      });
    } finally {
      setUploading(false);
    }
  }

  function handleSave() {
    setStatus(null);
    startTransition(async () => {
      try {
        const res = await saveHeroBackgroundImageAction({ mediaId });
        setStatus(res);
        if (res.ok) router.refresh();
      } catch (err) {
        setStatus({
          ok: false,
          message: err instanceof Error ? err.message : "Could not save hero image."
        });
      }
    });
  }

  function handleReset() {
    setMediaId(null);
    setPreviewUrl(defaultImageUrl);
    setStatus(null);
    startTransition(async () => {
      try {
        const res = await saveHeroBackgroundImageAction({ mediaId: null });
        setStatus(res);
        if (res.ok) router.refresh();
      } catch (err) {
        setStatus({
          ok: false,
          message: err instanceof Error ? err.message : "Could not restore default image."
        });
      }
    });
  }

  const isBusy = uploading || pending;

  return (
    <section className="admin-panel" id="section-hero-image">
      <div className="admin-panel-head">
        <h2>Homepage Hero Background Image</h2>
        <div className="admin-toolbar-actions">
          <button
            type="button"
            className="admin-mini-btn"
            onClick={handleReset}
            disabled={isBusy}
          >
            Reset to Default
          </button>
          <button
            type="button"
            className="admin-mini-btn is-primary"
            onClick={handleSave}
            disabled={isBusy}
          >
            {pending ? "Saving…" : "Save Changes"}
          </button>
        </div>
      </div>

      <div className="admin-hero-img-preview">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={previewUrl} alt="Homepage hero background preview" />
      </div>

      <div className="admin-hero-img-bar">
        <p className="admin-muted">
          {mediaId
            ? "Custom background image selected. Upload a new landscape photo to replace it."
            : "Using the default Himalayan mountain landscape photograph."}
        </p>
        <label className="admin-link-btn camp-file-btn">
          {uploading ? "Uploading…" : "Upload New Image"}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
            onChange={handleFileChange}
            disabled={isBusy}
            hidden
          />
        </label>
      </div>

      {status && (
        <p className={status.ok ? "admin-success" : "admin-error"} role="status">
          {status.message}
        </p>
      )}
    </section>
  );
}
