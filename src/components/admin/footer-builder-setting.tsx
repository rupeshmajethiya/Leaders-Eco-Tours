"use client";
import { useState, useTransition, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import {
  publishFooterBuilderAction,
  registerUploadedMediaAction,
  saveFooterBuilderDraftAction,
  type ActionState
} from "@/app/admin/actions";
import {
  ALLOWED_IMAGE_TYPES,
  convertToCleanWebP,
  describeImageFile
} from "@/lib/media/client-webp";
import { SocialPlatformIcon, type SocialIconName } from "@/components/footer-social-icon";
import type {
  FooterBuilder,
  FooterColumn,
  FooterContact,
  FooterItem,
  FooterSocial
} from "@/lib/content/footer-builder";

export function FooterBuilderSetting({
  initial
}: {
  initial: FooterBuilder | null;
}) {
  const router = useRouter();
  const [columns, setColumns] = useState<FooterColumn[]>(initial?.columns ?? []);
  const [logoUrl, setLogoUrl] = useState(initial?.logoUrl ?? "");
  const [logoMediaId, setLogoMediaId] = useState<string | null>(initial?.logoMediaId ?? null);
  const [logoWidth, setLogoWidth] = useState<number>(initial?.logoWidth ?? 180);
  const [logoMobileWidth, setLogoMobileWidth] = useState<number>(initial?.logoMobileWidth ?? 140);
  const [logoHeight, setLogoHeight] = useState<number | undefined>(initial?.logoHeight);
  const [contacts, setContacts] = useState<FooterContact[]>(initial?.contacts ?? []);
  const [socials, setSocials] = useState<FooterSocial[]>(initial?.socials ?? []);
  const [bgColor, setBgColor] = useState(initial?.background?.color ?? "#f4f8f6");
  const [bgOverlay, setBgOverlay] = useState<number>(initial?.background?.overlay ?? 0);
  const [bgPosition, setBgPosition] = useState(initial?.background?.position ?? "center");
  const [bgSize, setBgSize] = useState<"cover" | "contain" | "auto">(initial?.background?.size ?? "cover");
  const [bgRepeat, setBgRepeat] = useState<"no-repeat" | "repeat">(initial?.background?.repeat ?? "no-repeat");
  const [bgImageUrl, setBgImageUrl] = useState(initial?.background?.imageUrl ?? "");
  const [bgMediaId, setBgMediaId] = useState<string | null>(initial?.background?.mediaId ?? null);
  const [bandImageUrl, setBandImageUrl] = useState(initial?.landscapeBand?.imageUrl ?? "");
  const [bandMediaId, setBandMediaId] = useState<string | null>(initial?.landscapeBand?.mediaId ?? null);
  const [bandHeight, setBandHeight] = useState<"compact" | "standard" | "tall">(initial?.landscapeBand?.height ?? "standard");
  const [bandOverlay, setBandOverlay] = useState<number>(initial?.landscapeBand?.overlay ?? 45);
  const [bandPosition, setBandPosition] = useState<"center" | "top" | "bottom">(initial?.landscapeBand?.position ?? "center");
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingBg, setUploadingBg] = useState(false);
  const [uploadingBand, setUploadingBand] = useState(false);
  const [previewMode, setPreviewMode] = useState<"none" | "desktop" | "mobile">("none");
  const [status, setStatus] = useState<ActionState | null>(null);
  const [pending, startTransition] = useTransition();

  async function handleLogoUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      setStatus({ ok: false, message: "Choose a JPG, JPEG, PNG, or WebP image." });
      return;
    }
    setUploadingLogo(true);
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
      const alt = describeImageFile(file.name) || "Footer logo";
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
      setLogoMediaId(id);
      setLogoUrl(URL.createObjectURL(blob));
      setStatus({
        ok: true,
        message: `Logo uploaded (${Math.round(blob.size / 1024)} KB WebP). Save Draft or Publish Changes.`
      });
    } catch (err) {
      setStatus({ ok: false, message: err instanceof Error ? err.message : "Logo upload failed." });
    } finally {
      setUploadingLogo(false);
    }
  }

  async function handleBgUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      setStatus({ ok: false, message: "Choose a JPG, JPEG, PNG, or WebP image." });
      return;
    }
    setUploadingBg(true);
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
      const alt = describeImageFile(file.name) || "Footer background image";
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
      setBgMediaId(id);
      setBgImageUrl(URL.createObjectURL(blob));
      setStatus({
        ok: true,
        message: `Background image uploaded (${Math.round(blob.size / 1024)} KB WebP). Save Draft or Publish Changes.`
      });
    } catch (err) {
      setStatus({ ok: false, message: err instanceof Error ? err.message : "Background upload failed." });
    } finally {
      setUploadingBg(false);
    }
  }

  async function handleBandUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      setStatus({ ok: false, message: "Choose a JPG, JPEG, PNG, or WebP image." });
      return;
    }
    setUploadingBand(true);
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
      const { id, path, token } = (await urlRes.json()) as { id: string; path: string; token: string };
      const supabase = createSupabaseBrowserClient();
      const { error: uploadError } = await supabase.storage
        .from("camp-media")
        .uploadToSignedUrl(path, token, blob, { contentType: "image/webp" });
      if (uploadError) throw uploadError;
      const alt = describeImageFile(file.name) || "Footer landscape band";
      const reg = await registerUploadedMediaAction({
        id, path, alt, credit: "", author: "", license: "", width, height, illustrative: false, consent_confirmed: true
      });
      if (!reg.ok) throw new Error(reg.message);
      setBandMediaId(id);
      setBandImageUrl(URL.createObjectURL(blob));
      setStatus({
        ok: true,
        message: `Landscape band uploaded (${Math.round(blob.size / 1024)} KB WebP). Save Draft or Publish Changes.`
      });
    } catch (err) {
      setStatus({ ok: false, message: err instanceof Error ? err.message : "Landscape band upload failed." });
    } finally {
      setUploadingBand(false);
    }
  }

  function addColumn() {
    setColumns((prev) => [
      ...prev,
      {
        id: `col-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        width: "auto",
        align: "left",
        gap: "normal",
        items: []
      }
    ]);
    setStatus(null);
  }

  function updateColumn(colIdx: number, patch: Partial<FooterColumn>) {
    setColumns((prev) => prev.map((col, i) => (i === colIdx ? { ...col, ...patch } : col)));
    setStatus(null);
  }

  function removeColumn(colIdx: number) {
    setColumns((prev) => prev.filter((_, i) => i !== colIdx));
    setStatus(null);
  }

  function moveColumn(colIdx: number, dir: -1 | 1) {
    const target = colIdx + dir;
    setColumns((prev) => {
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(colIdx, 1);
      next.splice(target, 0, moved);
      return next;
    });
    setStatus(null);
  }

  function addItem(colIdx: number, type: FooterItem["type"]) {
    setColumns((prev) =>
      prev.map((col, i) =>
        i === colIdx
          ? {
              ...col,
              items: [
                ...col.items,
                {
                  id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                  type,
                  label: "",
                  href: type === "link" || type === "contact" || type === "social" ? "" : undefined,
                  newTab: type === "social"
                }
              ]
            }
          : col
      )
    );
    setStatus(null);
  }

  function updateItem(colIdx: number, itemIdx: number, patch: Partial<FooterItem>) {
    setColumns((prev) =>
      prev.map((col, i) =>
        i === colIdx
          ? { ...col, items: col.items.map((it, j) => (j === itemIdx ? { ...it, ...patch } : it)) }
          : col
      )
    );
    setStatus(null);
  }

  function removeItem(colIdx: number, itemIdx: number) {
    setColumns((prev) =>
      prev.map((col, i) =>
        i === colIdx ? { ...col, items: col.items.filter((_, j) => j !== itemIdx) } : col
      )
    );
    setStatus(null);
  }

  function moveItem(colIdx: number, itemIdx: number, dir: -1 | 1) {
    const target = itemIdx + dir;
    setColumns((prev) =>
      prev.map((col, i) => {
        if (i !== colIdx || target < 0 || target >= col.items.length) return col;
        const next = [...col.items];
        const [moved] = next.splice(itemIdx, 1);
        next.splice(target, 0, moved);
        return { ...col, items: next };
      })
    );
    setStatus(null);
  }

  function addContact(type: FooterContact["type"]) {
    setContacts((prev) => [
      ...prev,
      { id: `ct-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`, type, label: "", value: "" }
    ]);
    setStatus(null);
  }

  function addSocial(platform: FooterSocial["platform"]) {
    setSocials((prev) => [
      ...prev,
      { id: `soc-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`, platform, label: "", url: "https://" }
    ]);
    setStatus(null);
  }

  function buildPayload(): FooterBuilder {
    return {
      logoUrl: logoUrl || undefined,
      logoMediaId,
      logoWidth,
      logoMobileWidth,
      logoHeight,
      background: {
        color: bgColor,
        imageUrl: bgImageUrl || undefined,
        mediaId: bgMediaId,
        overlay: bgOverlay,
        position: bgPosition,
        size: bgSize,
        repeat: bgRepeat
      },
      landscapeBand: {
        mediaId: bandMediaId,
        imageUrl: bandImageUrl || undefined,
        height: bandHeight,
        overlay: bandOverlay,
        position: bandPosition
      },
      columns,
      contacts: contacts.filter((c) => c.value.trim().length > 0),
      socials: socials.filter((s) => s.url.trim().length > 0)
    };
  }

  function handleSaveDraft() {
    setStatus(null);
    startTransition(async () => {
      const res = await saveFooterBuilderDraftAction(buildPayload());
      setStatus(res);
      if (res.ok) router.refresh();
    });
  }

  function handlePublish() {
    if (!window.confirm("Publish these footer changes live across the entire website?")) return;
    setStatus(null);
    startTransition(async () => {
      const res = await publishFooterBuilderAction(buildPayload());
      setStatus(res);
      if (res.ok) router.refresh();
    });
  }

  return (
    <section className="admin-panel" id="section-footer-builder">
      <div className="admin-panel-head">
        <h2>Expandable Footer Builder</h2>
        <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap" }}>
          <button type="button" className="admin-mini-btn" onClick={addColumn} disabled={pending}>
            + Add Column
          </button>
          <button
            type="button"
            className="admin-mini-btn"
            onClick={() => setPreviewMode((m) => (m === "desktop" ? "none" : "desktop"))}
          >
            {previewMode === "desktop" ? "Hide Preview" : "Desktop Preview"}
          </button>
          <button
            type="button"
            className="admin-mini-btn"
            onClick={() => setPreviewMode((m) => (m === "mobile" ? "none" : "mobile"))}
          >
            {previewMode === "mobile" ? "Hide Preview" : "Mobile Preview"}
          </button>
          <button type="button" className="admin-mini-btn" onClick={handleSaveDraft} disabled={pending}>
            {pending ? "Saving…" : "Save Draft"}
          </button>
          <button type="button" className="admin-mini-btn is-primary" onClick={handlePublish} disabled={pending}>
            Publish Changes
          </button>
        </div>
      </div>

      {status && (
        <p className={status.ok ? "admin-success" : "admin-error"} role="status" style={{ marginTop: "0.75rem" }}>
          {status.message}
        </p>
      )}

      <p className="admin-muted">
        Build unlimited footer columns with logo, contact details, social links, headings, text, and clickable links. Saving a draft never changes the live website footer until you click <strong>Publish Changes</strong>.
      </p>

      {/* Logo Management */}
      <div style={{ padding: "0.85rem", borderRadius: "0.5rem", background: "#f4f8f6", border: "1px solid rgba(27,69,53,0.14)", marginBottom: "1rem" }}>
        <strong style={{ display: "block", marginBottom: "0.5rem" }}>Footer Logo</strong>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem", alignItems: "center" }}>
          <label className="admin-mini-btn camp-file-btn">
            {uploadingLogo ? "Uploading…" : logoUrl ? "Replace Logo" : "Upload Logo"}
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleLogoUpload} disabled={uploadingLogo || pending} hidden />
          </label>
          {logoUrl && (
            <button type="button" className="admin-mini-btn is-danger" onClick={() => { setLogoUrl(""); setLogoMediaId(null); }}>
              Remove Logo
            </button>
          )}
          <label style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem", fontSize: "0.82rem" }}>
            Desktop width (px)
            <input type="number" min={40} max={400} value={logoWidth} onChange={(e) => setLogoWidth(Number(e.target.value) || 180)} style={{ width: "70px" }} />
          </label>
          <label style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem", fontSize: "0.82rem" }}>
            Mobile width (px)
            <input type="number" min={40} max={300} value={logoMobileWidth} onChange={(e) => setLogoMobileWidth(Number(e.target.value) || 140)} style={{ width: "70px" }} />
          </label>
          <label style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem", fontSize: "0.82rem" }}>
            Max height (px)
            <input type="number" min={20} max={240} placeholder="Auto" value={logoHeight ?? ""} onChange={(e) => setLogoHeight(e.target.value ? Number(e.target.value) : undefined)} style={{ width: "70px" }} />
          </label>
        </div>
        {logoUrl && (
          <div style={{ marginTop: "0.65rem" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={logoUrl} alt="Footer logo preview" style={{ width: `${logoWidth}px`, maxWidth: "100%", height: logoHeight ? `${logoHeight}px` : "auto", objectFit: "contain", display: "block" }} />
          </div>
        )}
      </div>

      {/* Background Settings (Draft-Protected) */}
      <div style={{ padding: "0.85rem", borderRadius: "0.5rem", background: "#f4f8f6", border: "1px solid rgba(27,69,53,0.14)", marginBottom: "1rem" }}>
        <strong style={{ display: "block", marginBottom: "0.5rem" }}>Footer Background (Draft-Protected)</strong>
        <div className="admin-form-grid">
          <label>
            Background colour
            <input type="color" value={bgColor} onChange={(e) => { setBgColor(e.target.value); setStatus(null); }} style={{ width: "56px", height: "38px", padding: "2px", cursor: "pointer" }} />
          </label>
          <label>
            Overlay opacity (%)
            <input type="number" min={0} max={100} value={bgOverlay} onChange={(e) => { setBgOverlay(Number(e.target.value) || 0); setStatus(null); }} />
          </label>
          <label>
            Background position
            <select value={bgPosition} onChange={(e) => { setBgPosition(e.target.value); setStatus(null); }}>
              <option value="center">Center</option>
              <option value="top">Top</option>
              <option value="bottom">Bottom</option>
              <option value="left">Left</option>
              <option value="right">Right</option>
            </select>
          </label>
          <label>
            Background size
            <select value={bgSize} onChange={(e) => { setBgSize(e.target.value as "cover" | "contain" | "auto"); setStatus(null); }}>
              <option value="cover">Cover</option>
              <option value="contain">Contain</option>
              <option value="auto">Auto</option>
            </select>
          </label>
          <label>
            Background repeat
            <select value={bgRepeat} onChange={(e) => { setBgRepeat(e.target.value as "no-repeat" | "repeat"); setStatus(null); }}>
              <option value="no-repeat">No repeat</option>
              <option value="repeat">Repeat</option>
            </select>
          </label>
          <div>
            <span style={{ display: "block", marginBottom: "0.35rem", fontSize: "0.9rem", fontWeight: 500 }}>Background image</span>
            <div style={{ display: "flex", gap: "0.4rem", alignItems: "center", flexWrap: "wrap" }}>
              <label className="admin-mini-btn camp-file-btn">
                {uploadingBg ? "Uploading…" : bgImageUrl ? "Replace Image" : "Upload Image"}
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleBgUpload} disabled={uploadingBg || pending} hidden />
              </label>
              <input type="text" aria-label="Background image URL" placeholder="Or paste https://..." value={bgImageUrl} onChange={(e) => { setBgImageUrl(e.target.value); setBgMediaId(null); setStatus(null); }} style={{ flex: "1 1 160px" }} />
              {bgImageUrl && (
                <button type="button" className="admin-mini-btn is-danger" onClick={() => { setBgImageUrl(""); setBgMediaId(null); }}>
                  Remove
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Lower Landscape Band (Draft-Protected) */}
      <div style={{ padding: "0.85rem", borderRadius: "0.5rem", background: "#f4f8f6", border: "1px solid rgba(27,69,53,0.14)", marginBottom: "1rem" }}>
        <strong style={{ display: "block", marginBottom: "0.5rem" }}>Lower Landscape Band (Draft-Protected)</strong>
        <div className="admin-form-grid">
          <div>
            <span style={{ display: "block", marginBottom: "0.35rem", fontSize: "0.9rem", fontWeight: 500 }}>Landscape band image</span>
            <div style={{ display: "flex", gap: "0.4rem", alignItems: "center", flexWrap: "wrap" }}>
              <label className="admin-mini-btn camp-file-btn">
                {uploadingBand ? "Uploading…" : bandImageUrl ? "Replace Image" : "Upload Image"}
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleBandUpload} disabled={uploadingBand || pending} hidden />
              </label>
              {bandImageUrl && (
                <button type="button" className="admin-mini-btn is-danger" onClick={() => { setBandImageUrl(""); setBandMediaId(null); }}>
                  Remove
                </button>
              )}
            </div>
          </div>
          <label>
            Height
            <select value={bandHeight} onChange={(e) => { setBandHeight(e.target.value as "compact" | "standard" | "tall"); setStatus(null); }}>
              <option value="compact">Compact</option>
              <option value="standard">Standard</option>
              <option value="tall">Tall</option>
            </select>
          </label>
          <label>
            Overlay opacity (0–80%)
            <input type="number" min={0} max={80} value={bandOverlay} onChange={(e) => { setBandOverlay(Math.max(0, Math.min(80, Number(e.target.value) || 0))); setStatus(null); }} />
          </label>
          <label>
            Position
            <select value={bandPosition} onChange={(e) => { setBandPosition(e.target.value as "center" | "top" | "bottom"); setStatus(null); }}>
              <option value="center">Center</option>
              <option value="top">Top</option>
              <option value="bottom">Bottom</option>
            </select>
          </label>
        </div>
      </div>

      {/* Preview */}
      {previewMode !== "none" && (
        <div
          style={{
            marginBottom: "1rem",
            padding: "1rem",
            borderRadius: "0.5rem",
            border: "1px dashed rgba(27,69,53,0.3)",
            backgroundColor: bgColor,
            backgroundImage: bgImageUrl ? `url("${bgImageUrl}")` : undefined,
            backgroundPosition: bgPosition,
            backgroundSize: bgSize,
            backgroundRepeat: bgRepeat,
            maxWidth: previewMode === "mobile" ? "390px" : "100%",
            marginInline: previewMode === "mobile" ? "auto" : undefined
          }}
        >
          <div className="admin-muted" style={{ fontSize: "0.78rem", marginBottom: "0.5rem" }}>
            {previewMode === "mobile" ? "Mobile Preview (390px)" : "Desktop Preview (5-Column Grid)"}
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns:
                previewMode === "mobile" || !logoUrl ? "1fr" : "auto minmax(0, 1fr)",
              rowGap: "1.5rem",
              columnGap:
                previewMode === "mobile" ? "1.5rem" : "clamp(3rem, 7vw, 6.5rem)",
              alignItems: "start"
            }}
          >
            {logoUrl && (
              <div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={logoUrl}
                  alt="Logo preview"
                  style={{
                    width: `${previewMode === "mobile" ? logoMobileWidth : logoWidth}px`,
                    maxWidth: "100%",
                    height: logoHeight ? `${logoHeight}px` : "auto",
                    objectFit: "contain",
                    display: "block"
                  }}
                />
              </div>
            )}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: previewMode === "mobile" ? "1fr" : "repeat(5, minmax(0, 1fr))",
                gap: "1.25rem",
                alignItems: "start"
              }}
            >
            {columns.map((col) => (
              <div
                key={`prev-${col.id}`}
                style={{
                  textAlign: col.align ?? "left",
                  display: "flex",
                  flexDirection: "column",
                  gap: col.gap === "tight" ? "0.25rem" : col.gap === "relaxed" ? "0.75rem" : "0.45rem",
                  minWidth: 0
                }}
              >
                {col.items.map((it) => {
                  const href = it.href?.trim();
                  const itemStyle = {
                    color: "#133327",
                    fontSize: "1rem",
                    fontWeight: 600,
                    lineHeight: 1.35,
                    letterSpacing: "normal",
                    textDecoration: "none",
                    textWrap: "balance" as const
                  };
                  if (it.type === "heading") {
                    if (href) {
                      const openNew = Boolean(it.newTab) || href.startsWith("http://") || href.startsWith("https://");
                      return (
                        <a key={`p-${it.id}`} href={href} target={openNew ? "_blank" : undefined} rel={openNew ? "noopener noreferrer" : undefined} style={itemStyle}>
                          {it.label || "Heading"}
                        </a>
                      );
                    }
                    return <strong key={`p-${it.id}`} style={itemStyle}>{it.label || "Heading"}</strong>;
                  }
                  if (it.type === "text") {
                    return <span key={`p-${it.id}`} style={itemStyle}>{it.label || "Text"}</span>;
                  }
                  const linkHref = href || "#";
                  const openNew = Boolean(it.newTab) || linkHref.startsWith("http://") || linkHref.startsWith("https://");
                  return (
                    <a key={`p-${it.id}`} href={linkHref} target={openNew ? "_blank" : undefined} rel={openNew ? "noopener noreferrer" : undefined} style={itemStyle}>
                      {it.label || "Link"}
                    </a>
                  );
                })}
              </div>
            ))}
          </div>
          </div>
          {(contacts.length > 0 || socials.length > 0) && (
            <div style={{ marginTop: "1rem", paddingTop: "0.75rem", borderTop: "1px solid rgba(19,51,39,0.14)", display: "flex", flexWrap: "wrap", gap: "0.75rem 1.5rem", justifyContent: "space-between" }}>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem 1rem" }}>
                {contacts.map((c) => {
                  const text = c.label?.trim() || c.value;
                  if (c.type === "phone") {
                    const clean = c.value.replace(/[^\d+]/g, "");
                    return (
                      <a key={`pc-${c.id}`} href={`tel:${clean}`} style={{ fontSize: "0.85rem", fontWeight: 600, color: "#133327", textDecoration: "underline" }}>
                        {text}
                      </a>
                    );
                  }
                  if (c.type === "whatsapp") {
                    const digits = c.value.replace(/\D/g, "");
                    return (
                      <a key={`pc-${c.id}`} href={`https://wa.me/${digits}`} target="_blank" rel="noopener noreferrer" style={{ fontSize: "0.85rem", fontWeight: 600, color: "#133327", textDecoration: "underline" }}>
                        {text}
                      </a>
                    );
                  }
                  if (c.type === "email") {
                    const email = c.value.trim().replace(/^mailto:/i, "");
                    return (
                      <a key={`pc-${c.id}`} href={`mailto:${email}`} style={{ fontSize: "0.85rem", fontWeight: 600, color: "#133327", textDecoration: "underline" }}>
                        {text}
                      </a>
                    );
                  }
                  return (
                    <span key={`pc-${c.id}`} style={{ fontSize: "0.85rem", fontWeight: 600, color: "#133327", whiteSpace: "pre-line" }}>
                      {text}
                    </span>
                  );
                })}
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.6rem", alignItems: "center" }}>
                {socials.map((s) => {
                  const iconName: SocialIconName =
                    s.platform === "custom" ? (s.icon ?? "globe") : s.platform;
                  return (
                    <a
                      key={`ps-${s.id}`}
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={s.label?.trim() || s.platform}
                      title={s.label?.trim() || s.platform}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        textDecoration: "none"
                      }}
                    >
                      <SocialPlatformIcon name={iconName} size={22} />
                    </a>
                  );
                })}
              </div>
            </div>
          )}

          {/* Lower Landscape Band Live Preview (hidden when no image uploaded) */}
          {bandImageUrl && (
          <div
            style={{
              position: "relative",
              marginTop: "1rem",
              borderRadius: "0.35rem",
              overflow: "hidden",
              height:
                bandHeight === "compact"
                  ? "120px"
                  : bandHeight === "tall"
                    ? "290px"
                    : "200px",
              background: "#102e22",
              display: "flex",
              alignItems: "flex-end"
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={bandImageUrl}
              alt="Landscape band preview"
              style={{
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                objectFit: "cover",
                objectPosition: bandPosition
              }}
            />
            <div
              aria-hidden="true"
              style={{
                position: "absolute",
                inset: 0,
                background: `rgba(16, 46, 34, ${bandOverlay / 100})`
              }}
            />
            <span
              style={{
                position: "relative",
                zIndex: 1,
                padding: "0.5rem 0.75rem",
                fontSize: "0.8rem",
                color: "#ffffff",
                fontWeight: 600
              }}
            >
              Landscape Band · {bandHeight} · {bandOverlay}% overlay · {bandPosition}
            </span>
          </div>
          )}
        </div>
      )}

      {/* Columns */}
      {columns.length === 0 ? (
        <p className="admin-muted">
          No custom footer columns configured yet. The existing live footer remains active until you add columns and click <strong>Publish Changes</strong>.
        </p>
      ) : (
        <div className="admin-stack" style={{ gap: "1rem" }}>
          {columns.map((col, colIdx) => (
            <div key={col.id} style={{ border: "1px solid rgba(27,69,53,0.16)", borderRadius: "0.5rem", padding: "0.9rem", background: "#fafcfb" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", flexWrap: "wrap", marginBottom: "0.65rem" }}>
                <strong>Column {colIdx + 1}</strong>
                <div style={{ display: "flex", gap: "0.3rem", flexWrap: "wrap", alignItems: "center" }}>
                  <select aria-label={`Column ${colIdx + 1} width`} value={col.width} onChange={(e) => updateColumn(colIdx, { width: e.target.value as FooterColumn["width"] })} style={{ fontSize: "0.8rem", padding: "0.2rem 0.35rem" }}>
                    <option value="auto">Width: Auto</option>
                    <option value="narrow">Narrow</option>
                    <option value="normal">Normal</option>
                    <option value="wide">Wide</option>
                  </select>
                  <select aria-label={`Column ${colIdx + 1} alignment`} value={col.align} onChange={(e) => updateColumn(colIdx, { align: e.target.value as FooterColumn["align"] })} style={{ fontSize: "0.8rem", padding: "0.2rem 0.35rem" }}>
                    <option value="left">Align: Left</option>
                    <option value="center">Centre</option>
                    <option value="right">Right</option>
                  </select>
                  <select aria-label={`Column ${colIdx + 1} spacing`} value={col.gap} onChange={(e) => updateColumn(colIdx, { gap: e.target.value as FooterColumn["gap"] })} style={{ fontSize: "0.8rem", padding: "0.2rem 0.35rem" }}>
                    <option value="tight">Gap: Tight</option>
                    <option value="normal">Normal</option>
                    <option value="relaxed">Relaxed</option>
                  </select>
                  <button type="button" className="admin-mini-btn" onClick={() => addItem(colIdx, "heading")}>+ Heading</button>
                  <button type="button" className="admin-mini-btn" onClick={() => addItem(colIdx, "text")}>+ Text</button>
                  <button type="button" className="admin-mini-btn" onClick={() => addItem(colIdx, "link")}>+ Link</button>
                  <button type="button" className="admin-mini-btn" onClick={() => moveColumn(colIdx, -1)} disabled={colIdx === 0}>↑</button>
                  <button type="button" className="admin-mini-btn" onClick={() => moveColumn(colIdx, 1)} disabled={colIdx === columns.length - 1}>↓</button>
                  <button type="button" className="admin-mini-btn is-danger" onClick={() => removeColumn(colIdx)}>Remove</button>
                </div>
              </div>
              {col.items.length === 0 ? (
                <p className="admin-muted" style={{ margin: 0 }}>No items in this column yet.</p>
              ) : (
                <div className="admin-stack" style={{ gap: "0.5rem" }}>
                  {col.items.map((item, itemIdx) => (
                    <div key={item.id} style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", alignItems: "center", padding: "0.5rem", background: "#fff", border: "1px solid rgba(27,69,53,0.12)", borderRadius: "0.35rem" }}>
                      <span className="admin-muted" style={{ fontSize: "0.8rem", minWidth: "60px", textTransform: "capitalize" }}>{item.type}</span>
                      <input type="text" placeholder={item.type === "heading" ? "Heading text" : item.type === "text" ? "Description text" : "Link label"} value={item.label} onChange={(e) => updateItem(colIdx, itemIdx, { label: e.target.value })} style={{ flex: "1 1 180px" }} />
                      {(item.type === "heading" || item.type === "link" || item.type === "contact" || item.type === "social") && (
                        <>
                          <input type="text" placeholder={item.type === "heading" ? "Optional link URL" : "/path or https://..."} value={item.href ?? ""} onChange={(e) => updateItem(colIdx, itemIdx, { href: e.target.value })} style={{ flex: "1 1 180px" }} />
                          <label style={{ display: "inline-flex", alignItems: "center", gap: "0.25rem", fontSize: "0.82rem", whiteSpace: "nowrap" }}>
                            <input type="checkbox" checked={Boolean(item.newTab)} onChange={(e) => updateItem(colIdx, itemIdx, { newTab: e.target.checked })} />
                            New tab
                          </label>
                        </>
                      )}
                      <button type="button" className="admin-mini-btn" onClick={() => moveItem(colIdx, itemIdx, -1)} disabled={itemIdx === 0}>↑</button>
                      <button type="button" className="admin-mini-btn" onClick={() => moveItem(colIdx, itemIdx, 1)} disabled={itemIdx === col.items.length - 1}>↓</button>
                      <button type="button" className="admin-mini-btn is-danger" onClick={() => removeItem(colIdx, itemIdx)}>×</button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Contact Details */}
      <div style={{ marginTop: "1.25rem", padding: "0.85rem", borderRadius: "0.5rem", background: "#f4f8f6", border: "1px solid rgba(27,69,53,0.14)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.6rem" }}>
          <strong>Contact Details</strong>
          <div style={{ display: "flex", gap: "0.3rem", flexWrap: "wrap" }}>
            <button type="button" className="admin-mini-btn" onClick={() => addContact("phone")}>+ Phone</button>
            <button type="button" className="admin-mini-btn" onClick={() => addContact("whatsapp")}>+ WhatsApp</button>
            <button type="button" className="admin-mini-btn" onClick={() => addContact("email")}>+ Email</button>
            <button type="button" className="admin-mini-btn" onClick={() => addContact("address")}>+ Address</button>
          </div>
        </div>
        {contacts.length === 0 ? (
          <p className="admin-muted" style={{ margin: 0 }}>No contact entries added yet.</p>
        ) : (
          <div className="admin-stack" style={{ gap: "0.45rem" }}>
            {contacts.map((c, idx) => (
              <div key={c.id} style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem", alignItems: "center", padding: "0.45rem", background: "#fff", borderRadius: "0.35rem", border: "1px solid rgba(27,69,53,0.12)" }}>
                <span className="admin-muted" style={{ fontSize: "0.8rem", minWidth: "70px", textTransform: "capitalize" }}>{c.type}</span>
                <input type="text" placeholder="Optional label" value={c.label ?? ""} onChange={(e) => setContacts((prev) => prev.map((it, i) => (i === idx ? { ...it, label: e.target.value } : it)))} style={{ flex: "1 1 140px" }} />
                {c.type === "address" ? (
                  <textarea
                    rows={3}
                    placeholder="Full physical address (line breaks supported)"
                    value={c.value}
                    onChange={(e) => setContacts((prev) => prev.map((it, i) => (i === idx ? { ...it, value: e.target.value } : it)))}
                    style={{ flex: "2 1 260px", resize: "vertical" }}
                  />
                ) : (
                  <input type="text" placeholder={c.type === "email" ? "name@example.com" : "+91..."} value={c.value} onChange={(e) => setContacts((prev) => prev.map((it, i) => (i === idx ? { ...it, value: e.target.value } : it)))} style={{ flex: "2 1 200px" }} />
                )}
                <button type="button" className="admin-mini-btn" aria-label="Move contact up" disabled={idx === 0} onClick={() => setContacts((prev) => { const n = [...prev]; const [m] = n.splice(idx, 1); n.splice(idx - 1, 0, m); return n; })}>↑</button>
                <button type="button" className="admin-mini-btn" aria-label="Move contact down" disabled={idx === contacts.length - 1} onClick={() => setContacts((prev) => { const n = [...prev]; const [m] = n.splice(idx, 1); n.splice(idx + 1, 0, m); return n; })}>↓</button>
                <button type="button" className="admin-mini-btn is-danger" onClick={() => setContacts((prev) => prev.filter((_, i) => i !== idx))}>×</button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Social Media */}
      <div style={{ marginTop: "1rem", padding: "0.85rem", borderRadius: "0.5rem", background: "#f4f8f6", border: "1px solid rgba(27,69,53,0.14)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.6rem" }}>
          <strong>Social Media Links</strong>
          <div style={{ display: "flex", gap: "0.3rem", flexWrap: "wrap" }}>
            <button type="button" className="admin-mini-btn" onClick={() => addSocial("instagram")}>+ Instagram</button>
            <button type="button" className="admin-mini-btn" onClick={() => addSocial("facebook")}>+ Facebook</button>
            <button type="button" className="admin-mini-btn" onClick={() => addSocial("youtube")}>+ YouTube</button>
            <button type="button" className="admin-mini-btn" onClick={() => addSocial("linkedin")}>+ LinkedIn</button>
            <button type="button" className="admin-mini-btn" onClick={() => addSocial("custom")}>+ Custom</button>
          </div>
        </div>
        {socials.length === 0 ? (
          <p className="admin-muted" style={{ margin: 0 }}>No social media links added yet.</p>
        ) : (
          <div className="admin-stack" style={{ gap: "0.45rem" }}>
            {socials.map((s, idx) => (
              <div key={s.id} style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem", alignItems: "center", padding: "0.45rem", background: "#fff", borderRadius: "0.35rem", border: "1px solid rgba(27,69,53,0.12)" }}>
                <span
                  aria-label={s.label?.trim() || s.platform}
                  title={s.label?.trim() || s.platform}
                  style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: "28px" }}
                >
                  <SocialPlatformIcon name={s.platform === "custom" ? (s.icon ?? "globe") : s.platform} size={22} />
                </span>
                {s.platform === "custom" && (
                  <select
                    aria-label="Select icon"
                    value={s.icon ?? "globe"}
                    onChange={(e) => setSocials((prev) => prev.map((it, i) => (i === idx ? { ...it, icon: e.target.value as SocialIconName } : it)))}
                    style={{ fontSize: "0.8rem", padding: "0.25rem 0.4rem" }}
                  >
                    <option value="globe">Globe / Website</option>
                    <option value="instagram">Instagram</option>
                    <option value="facebook">Facebook</option>
                    <option value="youtube">YouTube</option>
                    <option value="linkedin">LinkedIn</option>
                  </select>
                )}
                <input type="text" placeholder="Optional label" value={s.label ?? ""} onChange={(e) => setSocials((prev) => prev.map((it, i) => (i === idx ? { ...it, label: e.target.value } : it)))} style={{ flex: "1 1 130px" }} />
                <input type="url" placeholder="https://..." value={s.url} onChange={(e) => setSocials((prev) => prev.map((it, i) => (i === idx ? { ...it, url: e.target.value } : it)))} style={{ flex: "2 1 220px" }} />
                <button type="button" className="admin-mini-btn" aria-label="Move social link up" disabled={idx === 0} onClick={() => setSocials((prev) => { const n = [...prev]; const [m] = n.splice(idx, 1); n.splice(idx - 1, 0, m); return n; })}>↑</button>
                <button type="button" className="admin-mini-btn" aria-label="Move social link down" disabled={idx === socials.length - 1} onClick={() => setSocials((prev) => { const n = [...prev]; const [m] = n.splice(idx, 1); n.splice(idx + 1, 0, m); return n; })}>↓</button>
                <button type="button" className="admin-mini-btn is-danger" onClick={() => setSocials((prev) => prev.filter((_, i) => i !== idx))}>×</button>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
