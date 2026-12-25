"use client";
import { useState, useTransition, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import {
  registerUploadedMediaAction,
  saveFooterBackgroundSettingsAction,
  type ActionState
} from "@/app/admin/actions";
import {
  ALLOWED_IMAGE_TYPES,
  convertToCleanWebP,
  describeImageFile
} from "@/lib/media/client-webp";
import type {
  FooterBackgroundHeight,
  FooterBackgroundPosition,
  FooterBackgroundSettings
} from "@/lib/content/footer-settings";

export function FooterBackgroundSetting({
  initialSettings,
  initialImageUrl
}: {
  initialSettings: FooterBackgroundSettings;
  initialImageUrl: string;
}) {
  const router = useRouter();
  const [settings, setSettings] = useState<FooterBackgroundSettings>(initialSettings);
  const [previewUrl, setPreviewUrl] = useState(initialImageUrl);
  const [uploading, setUploading] = useState(false);
  const [status, setStatus] = useState<ActionState | null>(null);
  const [pending, startTransition] = useTransition();

  function patchSettings(patch: Partial<FooterBackgroundSettings>) {
    setSettings((current) => ({ ...current, ...patch }));
    setStatus(null);
  }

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

      const alt = describeImageFile(file.name) || "Footer nature background";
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

      setSettings((current) => ({ ...current, mediaId: id }));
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

  function handleRemove() {
    setSettings((current) => ({ ...current, mediaId: null }));
    setPreviewUrl("");
    setStatus({
      ok: true,
      message: "Image removed from the preview. Click Save Changes to publish the dark-green fallback."
    });
  }

  function handleSave() {
    setStatus(null);
    startTransition(async () => {
      try {
        const res = await saveFooterBackgroundSettingsAction(settings);
        setStatus(res);
        if (res.ok) router.refresh();
      } catch (err) {
        setStatus({
          ok: false,
          message: err instanceof Error ? err.message : "Could not save footer settings."
        });
      }
    });
  }

  const isBusy = uploading || pending;

  return (
    <section className="admin-panel" id="section-footer-background">
      <div className="admin-panel-head">
        <h2>Footer Background Image</h2>
        <button
          type="button"
          className="admin-mini-btn is-primary"
          onClick={handleSave}
          disabled={isBusy}
        >
          {pending ? "Saving…" : "Save Changes"}
        </button>
      </div>

      <p className="admin-muted">
        Upload a nature or landscape image for the lower footer. The live footer
        keeps the current image until you click Save Changes.
      </p>

      <div
        className={`admin-footer-bg-preview is-height-${settings.height}`}
        aria-label="Footer background preview"
      >
        {previewUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={previewUrl}
            alt="Footer background preview"
            style={{ objectPosition: settings.position }}
          />
        ) : null}
        <div
          className="admin-footer-bg-preview-overlay"
          style={{ opacity: settings.overlay / 100 }}
        />
        <span>Footer copyright area preview</span>
      </div>

      <div className="admin-hero-img-bar">
        <p className="admin-muted">
          {settings.mediaId
            ? "Custom footer image selected."
            : "No image selected. The footer uses a dark-green fallback."}
        </p>
        <div className="admin-toolbar-actions">
          <label className="admin-link-btn camp-file-btn">
            {uploading ? "Uploading…" : settings.mediaId ? "Replace Image" : "Upload Image"}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
              onChange={handleFileChange}
              disabled={isBusy}
              hidden
            />
          </label>
          <button
            type="button"
            className="admin-mini-btn"
            onClick={handleRemove}
            disabled={isBusy || !settings.mediaId}
          >
            Remove Image
          </button>
        </div>
      </div>

      <div className="admin-form-grid">
        <label>
          Background position
          <select
            value={settings.position}
            onChange={(e) =>
              patchSettings({
                position: e.target.value as FooterBackgroundPosition
              })
            }
          >
            <option value="center">Centre</option>
            <option value="top">Top</option>
            <option value="bottom">Bottom</option>
          </select>
        </label>

        <label>
          Background image height
          <select
            value={settings.height}
            onChange={(e) =>
              patchSettings({
                height: e.target.value as FooterBackgroundHeight
              })
            }
          >
            <option value="compact">Compact</option>
            <option value="standard">Standard</option>
            <option value="tall">Tall</option>
          </select>
        </label>

        <label className="admin-full">
          Overlay darkness: {settings.overlay}%
          <input
            type="range"
            min="0"
            max="80"
            step="5"
            value={settings.overlay}
            onChange={(e) => patchSettings({ overlay: Number(e.target.value) })}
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
