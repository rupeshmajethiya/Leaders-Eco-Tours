"use client";
import { useState, useTransition, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import {
  registerUploadedMediaAction,
  saveHeroSettingsAction,
  type ActionState
} from "@/app/admin/actions";
import {
  DEFAULT_HERO_SETTINGS,
  type HeroSettings
} from "@/lib/content/hero-settings";
import {
  ALLOWED_IMAGE_TYPES,
  convertToCleanWebP,
  describeImageFile
} from "@/lib/media/client-webp";

export function HeroBackgroundEditor({
  initial,
  initialImageUrl,
  defaultImageUrl,
  brandName,
  tagline,
  heroLine
}: {
  initial: HeroSettings;
  initialImageUrl: string;
  defaultImageUrl: string;
  brandName: string;
  tagline: string;
  heroLine: string;
}) {
  const router = useRouter();
  const [settings, setSettings] = useState<HeroSettings>(initial);
  const [previewUrl, setPreviewUrl] = useState<string>(initialImageUrl || defaultImageUrl);
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState<ActionState | null>(null);
  const [saveMsg, setSaveMsg] = useState<ActionState | null>(null);
  const [pending, startTransition] = useTransition();

  const words = brandName.split(" ");
  const lineOne = words[0] ?? brandName;
  const lineTwo = words.slice(1).join(" ");

  function patch(next: Partial<HeroSettings>) {
    setSettings((prev) => ({ ...prev, ...next }));
    setSaveMsg(null);
  }

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      setUploadMsg({ ok: false, message: "Choose a JPG, JPEG, PNG, or WebP image." });
      return;
    }

    setUploading(true);
    setUploadMsg(null);
    setSaveMsg(null);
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
        throw new Error(body.message || "Could not prepare image upload.");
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

      const alt = describeImageFile(file.name) || "Homepage hero background";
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

      const objectUrl = URL.createObjectURL(blob);
      setPreviewUrl(objectUrl);
      patch({ mediaId: id });
      setUploadMsg({
        ok: true,
        message: `Image uploaded (${Math.round(blob.size / 1024)} KB WebP). Preview updated — click Save Changes to publish it.`
      });
    } catch (err) {
      setUploadMsg({
        ok: false,
        message: err instanceof Error ? err.message : "Image upload failed."
      });
    } finally {
      setUploading(false);
    }
  }

  function handleSave() {
    setSaveMsg(null);
    startTransition(async () => {
      try {
        const res = await saveHeroSettingsAction(settings);
        setSaveMsg(res);
        if (res.ok) {
          router.refresh();
        }
      } catch (err) {
        setSaveMsg({
          ok: false,
          message: err instanceof Error ? err.message : "Could not save hero background settings."
        });
      }
    });
  }

  function handleReset() {
    const resetValues: HeroSettings = { ...DEFAULT_HERO_SETTINGS };
    setSettings(resetValues);
    setPreviewUrl(defaultImageUrl);
    setUploadMsg(null);
    setSaveMsg(null);
    startTransition(async () => {
      try {
        const res = await saveHeroSettingsAction(resetValues);
        setSaveMsg(
          res.ok
            ? { ok: true, message: "Homepage hero background restored to default and saved." }
            : res
        );
        if (res.ok) {
          router.refresh();
        }
      } catch (err) {
        setSaveMsg({
          ok: false,
          message: err instanceof Error ? err.message : "Could not reset hero background."
        });
      }
    });
  }

  const isBusy = uploading || pending;

  return (
    <section className="admin-panel" id="section-hero-background">
      <div className="admin-panel-head">
        <h2>Manage Homepage Hero Background</h2>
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

      {/* Live Preview */}
      <div className="admin-hero-preview-wrap" aria-label="Live hero preview">
        <div className="admin-hero-preview">
          <div className="admin-hero-preview-media">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewUrl}
              alt="Homepage hero background preview"
              className="admin-hero-preview-img"
              style={{ opacity: settings.imageOpacity / 100 }}
            />
            {settings.overlayEnabled && (
              <div
                className="admin-hero-preview-overlay"
                style={{
                  backgroundColor: settings.overlayColor,
                  opacity: settings.overlayOpacity / 100
                }}
                aria-hidden="true"
              />
            )}
            <div className="admin-hero-preview-scrim" aria-hidden="true" />
          </div>

          <div className="admin-hero-preview-wordmark">
            <span>{lineOne}</span>
            <span>{lineTwo}</span>
          </div>

          <div className="admin-hero-preview-stage">
            <svg
              className="admin-hero-preview-ridge"
              viewBox="0 0 1440 220"
              preserveAspectRatio="xMidYMax slice"
              aria-hidden="true"
            >
              <path
                d="M0 156 L110 120 L215 138 L350 86 L475 112 L615 58 L735 94 L870 36 L995 78 L1135 28 L1260 66 L1365 44 L1440 62 V220 H0 Z"
                fill="#1f4f40"
                fillOpacity="0.62"
              />
              <path
                d="M0 142 Q125 116 245 136 L385 104 Q515 128 635 88 Q750 118 890 80 L1035 114 Q1165 72 1300 100 L1440 76 V220 H0 Z"
                fill="#1B4535"
              />
              <path
                d="M0 172 Q220 150 430 158 T890 116 T1280 122 L1440 108"
                fill="none"
                stroke="#DD633C"
                strokeWidth="3.5"
                strokeLinecap="round"
                opacity="0.9"
              />
              <path
                d="M0 186 Q210 164 430 178 T900 156 T1295 162 L1440 148 V224 H0 Z"
                fill="#133327"
              />
            </svg>
            <div className="admin-hero-preview-base">
              <p className="admin-hero-preview-tagline">{tagline}</p>
              <p className="admin-hero-preview-desc">{heroLine}</p>
            </div>
          </div>
        </div>
        <p className="admin-muted">
          Live preview — changes update immediately here before you click Save Changes.
        </p>
      </div>

      {/* Upload control */}
      <div className="admin-hero-controls">
        <div className="admin-hero-control-row">
          <div>
            <strong>Active background image</strong>
            <p className="admin-muted">
              {settings.mediaId
                ? "Using a custom uploaded image."
                : "Using the default Himalayan ridge photograph."}
            </p>
          </div>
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

        {uploadMsg && (
          <p className={uploadMsg.ok ? "admin-success" : "admin-error"} role="status">
            {uploadMsg.message}
          </p>
        )}

        {/* Background Image Opacity slider */}
        <label className="admin-slider-field">
          <span className="admin-slider-head">
            <span>Background Image Opacity</span>
            <strong>{settings.imageOpacity}%</strong>
          </span>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={settings.imageOpacity}
            onChange={(e) => patch({ imageOpacity: Number(e.target.value) })}
          />
          <span className="admin-muted">
            Controls only the background photograph. Text, logo, mountain graphics, buttons, and navigation stay fully visible.
          </span>
        </label>

        {/* Independent overlay controls */}
        <div className="admin-hero-overlay-box">
          <label className="camp-admin-inline-check">
            <input
              type="checkbox"
              checked={settings.overlayEnabled}
              onChange={(e) => patch({ overlayEnabled: e.target.checked })}
            />
            <strong>Enable background colour overlay</strong>
          </label>

          {settings.overlayEnabled && (
            <div className="admin-form-grid">
              <label>
                Overlay colour
                <div className="admin-color-row">
                  <input
                    type="color"
                    value={settings.overlayColor}
                    onChange={(e) => patch({ overlayColor: e.target.value })}
                    aria-label="Overlay colour"
                  />
                  <span>{settings.overlayColor}</span>
                  <button
                    type="button"
                    className="admin-mini-btn"
                    onClick={() => patch({ overlayColor: DEFAULT_HERO_SETTINGS.overlayColor })}
                  >
                    Default green
                  </button>
                </div>
              </label>

              <label className="admin-slider-field">
                <span className="admin-slider-head">
                  <span>Overlay Opacity</span>
                  <strong>{settings.overlayOpacity}%</strong>
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={settings.overlayOpacity}
                  onChange={(e) => patch({ overlayOpacity: Number(e.target.value) })}
                />
              </label>
            </div>
          )}
        </div>
      </div>

      {saveMsg && (
        <p className={saveMsg.ok ? "admin-success" : "admin-error"} role="status">
          {saveMsg.message}
        </p>
      )}
    </section>
  );
}
