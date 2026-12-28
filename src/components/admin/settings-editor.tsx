"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  saveSettingsAction,
  saveSettingsSectionAction,
  type ActionState
} from "@/app/admin/actions";
import {
  CORE_NAVIGATION_IDS,
  navigationHrefSchema,
  type NavigationChildItem,
  type NavigationItem
} from "@/lib/content/navigation";

export type SafetyPointModel = {
  id: string;
  text: string;
  placement: "safety" | "parent";
};

export type SettingsModel = {
  name: string;
  tagline: string;
  hero_line: string;
  phone: string;
  phone_href: string;
  whatsapp: string;
  email: string;
  address: string;
  social_instagram: string;
  social_facebook: string;
  social_youtube: string;
  safety_points: SafetyPointModel[];
  navigation_items: NavigationItem[];
};

export function SettingsEditor({ initial }: { initial: SettingsModel }) {
  const router = useRouter();
  const [form, setForm] = useState<SettingsModel>(initial);
  const [dirty, setDirty] = useState(false);

  const [allMsg, setAllMsg] = useState<ActionState | null>(null);
  const [brandMsg, setBrandMsg] = useState<ActionState | null>(null);
  const [socialsMsg, setSocialsMsg] = useState<ActionState | null>(null);
  const [navMsg, setNavMsg] = useState<ActionState | null>(null);
  const [safetyMsg, setSafetyMsg] = useState<ActionState | null>(null);

  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);

  const [pendingKey, setPendingKey] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const patchForm = (patch: Partial<SettingsModel>) => {
    setForm((prev) => ({ ...prev, ...patch }));
    setDirty(true);
    setAllMsg(null);
  };

  const patchNavItem = (idx: number, patch: Partial<NavigationItem>) => {
    setForm((prev) => ({
      ...prev,
      navigation_items: prev.navigation_items.map((item, i) =>
        i === idx ? { ...item, ...patch } : item
      )
    }));
    setDirty(true);
    setNavMsg(null);
    setAllMsg(null);
  };

  const addNavItem = () => {
    const newItem: NavigationItem = {
      id: `nav-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      label: "",
      href: "",
      style: "link"
    };
    setForm((prev) => ({
      ...prev,
      navigation_items: [...prev.navigation_items, newItem]
    }));
    setDirty(true);
    setNavMsg(null);
    setAllMsg(null);
  };

  const removeNavItem = (idx: number) => {
    const item = form.navigation_items[idx];
    if (!item) return;
    const displayName = item.label.trim() || `item #${idx + 1}`;
    if (
      !window.confirm(
        `Remove "${displayName}" from the website navigation menu? This will not delete the page or its content. Click "Save Changes" afterward to apply it to the live website.`
      )
    ) {
      return;
    }
    setForm((prev) => ({
      ...prev,
      navigation_items: prev.navigation_items.filter((_, i) => i !== idx)
    }));
    setDirty(true);
    setNavMsg({
      ok: true,
      message: `Removed "${displayName}" from the list. Click Save Changes to update the live website.`
    });
    setAllMsg(null);
  };

  const moveNavItem = (fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx) return;
    setForm((prev) => {
      if (toIdx < 0 || toIdx >= prev.navigation_items.length) return prev;
      const next = [...prev.navigation_items];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return { ...prev, navigation_items: next };
    });
    setDirty(true);
    setNavMsg(null);
    setAllMsg(null);
  };

  const addNavChild = (parentIdx: number) => {
    const newChild: NavigationChildItem = {
      id: `sub-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      label: "",
      href: ""
    };
    setForm((prev) => ({
      ...prev,
      navigation_items: prev.navigation_items.map((item, i) =>
        i === parentIdx
          ? { ...item, children: [...(item.children ?? []), newChild] }
          : item
      )
    }));
    setDirty(true);
    setNavMsg(null);
    setAllMsg(null);
  };

  const patchNavChild = (
    parentIdx: number,
    childIdx: number,
    patch: Partial<NavigationChildItem>
  ) => {
    setForm((prev) => ({
      ...prev,
      navigation_items: prev.navigation_items.map((item, i) => {
        if (i !== parentIdx) return item;
        const nextChildren = (item.children ?? []).map((child, j) =>
          j === childIdx ? { ...child, ...patch } : child
        );
        return { ...item, children: nextChildren };
      })
    }));
    setDirty(true);
    setNavMsg(null);
    setAllMsg(null);
  };

  const removeNavChild = (parentIdx: number, childIdx: number) => {
    const child = form.navigation_items[parentIdx]?.children?.[childIdx];
    const displayName = child?.label?.trim() || `dropdown item #${childIdx + 1}`;
    if (
      !window.confirm(
        `Remove "${displayName}" from this dropdown menu? This will not delete the page. Click Save afterward to update the live website.`
      )
    ) {
      return;
    }
    setForm((prev) => ({
      ...prev,
      navigation_items: prev.navigation_items.map((item, i) => {
        if (i !== parentIdx) return item;
        const nextChildren = (item.children ?? []).filter((_, j) => j !== childIdx);
        return {
          ...item,
          children: nextChildren.length > 0 ? nextChildren : undefined
        };
      })
    }));
    setDirty(true);
    setNavMsg({
      ok: true,
      message: `Removed "${displayName}". Click Save menu to update the live website.`
    });
    setAllMsg(null);
  };

  const moveNavChild = (parentIdx: number, fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx) return;
    setForm((prev) => ({
      ...prev,
      navigation_items: prev.navigation_items.map((item, i) => {
        if (i !== parentIdx) return item;
        const children = [...(item.children ?? [])];
        if (toIdx < 0 || toIdx >= children.length) return item;
        const [moved] = children.splice(fromIdx, 1);
        children.splice(toIdx, 0, moved);
        return { ...item, children };
      })
    }));
    setDirty(true);
    setNavMsg(null);
    setAllMsg(null);
  };

  const validateNavItems = (): string | null => {
    if (form.navigation_items.length === 0) {
      return "Keep at least one navigation item.";
    }
    for (let i = 0; i < form.navigation_items.length; i += 1) {
      const item = form.navigation_items[i];
      const label = item.label.trim();
      const href = item.href.trim();
      if (!label) {
        return `Navigation item #${i + 1}: Menu Name cannot be blank.`;
      }
      if (label.length > 40) {
        return `Navigation item #${i + 1}: Menu Name must be 40 characters or fewer.`;
      }
      const hrefCheck = navigationHrefSchema.safeParse(href);
      if (!hrefCheck.success) {
        return `Navigation item #${i + 1} (${label}): ${
          hrefCheck.error.issues[0]?.message ?? "Enter a valid page link / URL."
        }`;
      }
    }
    return null;
  };

  const normalizedNavItems = (): NavigationItem[] =>
    form.navigation_items.map((item) => ({
      ...item,
      label: item.label.trim(),
      href: item.href.trim()
    }));

  const updatePoint = (idx: number, patch: Partial<SafetyPointModel>) => {
    setForm((prev) => ({
      ...prev,
      safety_points: prev.safety_points.map((pt, i) => (i === idx ? { ...pt, ...patch } : pt))
    }));
    setDirty(true);
    setSafetyMsg(null);
    setAllMsg(null);
  };

  const saveSection = (section: "brand" | "socials" | "safety" | "navigation") => {
    if (section === "navigation") {
      const validationError = validateNavItems();
      if (validationError) {
        setNavMsg({ ok: false, message: validationError });
        return;
      }
    }
    setPendingKey(section);
    startTransition(async () => {
      try {
        const payload =
          section === "brand"
            ? {
                name: form.name,
                tagline: form.tagline,
                hero_line: form.hero_line,
                phone: form.phone,
                phone_href: form.phone_href,
                whatsapp: form.whatsapp,
                email: form.email,
                address: form.address
              }
            : section === "socials"
            ? {
                social_instagram: form.social_instagram,
                social_facebook: form.social_facebook,
                social_youtube: form.social_youtube
              }
            : section === "navigation"
            ? {
                navigation_items: normalizedNavItems()
              }
            : { safety_points: form.safety_points };

        const res = await saveSettingsSectionAction(section, payload);
        if (section === "brand") setBrandMsg(res);
        if (section === "socials") setSocialsMsg(res);
        if (section === "navigation") setNavMsg(res);
        if (section === "safety") setSafetyMsg(res);
        if (res.ok) {
          setDirty(false);
          router.refresh();
        }
      } catch (err) {
        const fail: ActionState = {
          ok: false,
          message: err instanceof Error ? err.message : "Could not save right now."
        };
        if (section === "brand") setBrandMsg(fail);
        if (section === "socials") setSocialsMsg(fail);
        if (section === "navigation") setNavMsg(fail);
        if (section === "safety") setSafetyMsg(fail);
      } finally {
        setPendingKey(null);
      }
    });
  };

  const handleSaveAll = () => {
    const validationError = validateNavItems();
    if (validationError) {
      setNavMsg({ ok: false, message: validationError });
      setAllMsg({ ok: false, message: validationError });
      return;
    }
    setPendingKey("all");
    startTransition(async () => {
      try {
        const res = await saveSettingsAction({
          ...form,
          navigation_items: normalizedNavItems()
        });
        setAllMsg(res);
        if (res.ok) {
          setDirty(false);
          router.refresh();
        }
      } catch (err) {
        setAllMsg({
          ok: false,
          message: err instanceof Error ? err.message : "Could not save settings."
        });
      } finally {
        setPendingKey(null);
      }
    });
  };

  const isBusy = pendingKey !== null;

  return (
    <div className="admin-stack">
      {/* Sticky top save bar — always reachable without scrolling */}
      <div className="admin-sticky-bar">
        <div className="admin-sticky-info">
          <span className={dirty ? "admin-dirty-pill" : "admin-saved-pill"}>
            {dirty ? "Unsaved changes" : "Up to date"}
          </span>
          <a href="/" target="_blank" rel="noreferrer" className="admin-link-btn">
            View live site ↗
          </a>
        </div>
        <button
          type="button"
          className="button"
          onClick={handleSaveAll}
          disabled={isBusy}
        >
          {pendingKey === "all" ? "Saving all…" : "Save all settings"}
        </button>
      </div>

      {allMsg && (
        <p className={allMsg.ok ? "admin-success" : "admin-error"} role="status">
          {allMsg.message}
        </p>
      )}

      {/* Section: Manage Website Navigation */}
      <section className="admin-panel" id="section-navigation">
        <div className="admin-panel-head">
          <h2>Manage Website Navigation</h2>
          <button
            type="button"
            className="admin-mini-btn is-primary"
            onClick={() => saveSection("navigation")}
            disabled={isBusy}
          >
            {pendingKey === "navigation" ? "Saving…" : "Save Changes"}
          </button>
        </div>

        <p className="admin-muted">
          Drag rows up or down (or use the arrow buttons) to change the live menu order. The Enquire Now button keeps its orange styling in any position.
        </p>

        <div className="admin-days-list">
          {form.navigation_items.map((item, idx) => {
            const isCore = CORE_NAVIGATION_IDS.has(item.id);
            const isBlankLabel = item.label.trim().length === 0;
            const isInvalidHref = !navigationHrefSchema.safeParse(item.href.trim()).success;
            const itemClasses = [
              "admin-day-card",
              "admin-nav-item",
              dragIndex === idx ? "is-dragging" : "",
              dropIndex === idx && dragIndex !== null && dragIndex !== idx ? "is-drop-target" : ""
            ]
              .filter(Boolean)
              .join(" ");

            return (
              <div
                key={item.id}
                className={itemClasses}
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
                    moveNavItem(fromIdx, idx);
                  }
                  setDragIndex(null);
                  setDropIndex(null);
                }}
                onDragEnd={() => {
                  setDragIndex(null);
                  setDropIndex(null);
                }}
              >
                <div className="admin-nav-item-head">
                  <div className="admin-nav-item-meta">
                    <span className="admin-nav-handle" title="Drag to reorder" aria-hidden="true">
                      ⋮⋮
                    </span>
                    <span className="admin-nav-order">#{idx + 1}</span>
                    {item.style === "button" && (
                      <span className="admin-nav-badge is-cta">Orange button</span>
                    )}
                    {!isCore && <span className="admin-nav-badge">Custom</span>}
                  </div>
                  <div className="admin-nav-item-actions">
                    <button
                      type="button"
                      className="admin-mini-btn"
                      aria-label={`Move ${item.label || `item ${idx + 1}`} up`}
                      onClick={() => moveNavItem(idx, idx - 1)}
                      disabled={idx === 0 || isBusy}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className="admin-mini-btn"
                      aria-label={`Move ${item.label || `item ${idx + 1}`} down`}
                      onClick={() => moveNavItem(idx, idx + 1)}
                      disabled={idx === form.navigation_items.length - 1 || isBusy}
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      className="admin-mini-btn is-danger"
                      aria-label={`Remove ${item.label || `item ${idx + 1}`}`}
                      onClick={() => removeNavItem(idx)}
                      disabled={isBusy}
                    >
                      Remove
                    </button>
                  </div>
                </div>

                <div className="admin-form-grid">
                  <label>
                    Menu Name
                    <input
                      type="text"
                      maxLength={40}
                      required
                      aria-invalid={isBlankLabel}
                      placeholder="e.g. About Us"
                      value={item.label}
                      onChange={(e) => patchNavItem(idx, { label: e.target.value })}
                    />
                  </label>
                  <label>
                    Page Link / URL
                    <input
                      type="text"
                      maxLength={300}
                      required
                      aria-invalid={isInvalidHref}
                      placeholder="/about or #contact or https://..."
                      value={item.href}
                      onChange={(e) => patchNavItem(idx, { href: e.target.value })}
                    />
                  </label>
                </div>

                {/* Dropdown sub-items editor (e.g. Special Programmes) */}
                {item.style !== "button" && (
                  <div className="admin-nav-children">
                    {(item.children ?? []).length > 0 && (
                      <div className="admin-nav-children-list">
                        <span className="admin-muted">
                          Dropdown entries ({(item.children ?? []).length}):
                        </span>
                        {(item.children ?? []).map((child, childIdx) => {
                          const childList = item.children ?? [];
                          const isChildBlank = child.label.trim().length === 0;
                          const isChildInvalidHref =
                            child.href.trim().length > 0 &&
                            !navigationHrefSchema.safeParse(child.href).success;
                          return (
                            <div key={child.id} className="admin-nav-child-row">
                              <div className="admin-form-grid">
                                <label>
                                  Sub-item Name
                                  <input
                                    type="text"
                                    maxLength={60}
                                    required
                                    aria-invalid={isChildBlank}
                                    placeholder="e.g. Corporate Programmes"
                                    value={child.label}
                                    onChange={(e) =>
                                      patchNavChild(idx, childIdx, { label: e.target.value })
                                    }
                                  />
                                </label>
                                <label>
                                  Sub-item Link / URL
                                  <input
                                    type="text"
                                    maxLength={300}
                                    required
                                    aria-invalid={isChildInvalidHref}
                                    placeholder="/corporate-programmes"
                                    value={child.href}
                                    onChange={(e) =>
                                      patchNavChild(idx, childIdx, { href: e.target.value })
                                    }
                                  />
                                </label>
                              </div>
                              <div className="admin-nav-item-actions">
                                <button
                                  type="button"
                                  className="admin-mini-btn"
                                  aria-label={`Move ${child.label || `sub-item ${childIdx + 1}`} up`}
                                  onClick={() => moveNavChild(idx, childIdx, childIdx - 1)}
                                  disabled={childIdx === 0 || isBusy}
                                >
                                  ↑
                                </button>
                                <button
                                  type="button"
                                  className="admin-mini-btn"
                                  aria-label={`Move ${child.label || `sub-item ${childIdx + 1}`} down`}
                                  onClick={() => moveNavChild(idx, childIdx, childIdx + 1)}
                                  disabled={childIdx === childList.length - 1 || isBusy}
                                >
                                  ↓
                                </button>
                                <button
                                  type="button"
                                  className="admin-mini-btn is-danger"
                                  aria-label={`Remove ${child.label || `sub-item ${childIdx + 1}`}`}
                                  onClick={() => removeNavChild(idx, childIdx)}
                                  disabled={isBusy}
                                >
                                  Remove
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                    <button
                      type="button"
                      className="admin-mini-btn"
                      onClick={() => addNavChild(idx)}
                      disabled={isBusy || (item.children?.length ?? 0) >= 10}
                    >
                      + Add Dropdown Item
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="admin-form-actions">
          <button
            type="button"
            className="admin-link-btn"
            onClick={addNavItem}
            disabled={isBusy || form.navigation_items.length >= 20}
          >
            + Add Navigation Item
          </button>
        </div>

        {navMsg && (
          <p className={navMsg.ok ? "admin-success" : "admin-error"} role="status">
            {navMsg.message}
          </p>
        )}
      </section>

      {/* Section 1: Brand & contact details */}
      <section className="admin-panel" id="section-brand">
        <div className="admin-panel-head">
          <h2>Brand & contact details</h2>
          <button
            type="button"
            className="admin-mini-btn is-primary"
            onClick={() => saveSection("brand")}
            disabled={isBusy}
          >
            {pendingKey === "brand" ? "Saving…" : "Save brand & contact"}
          </button>
        </div>

        <div className="admin-form-grid">
          <label>
            Business name
            <input value={form.name} onChange={(e) => patchForm({ name: e.target.value })} />
          </label>
          <label>
            Tagline
            <input value={form.tagline} onChange={(e) => patchForm({ tagline: e.target.value })} />
          </label>
          <label className="admin-full">
            Hero line
            <textarea rows={2} value={form.hero_line} onChange={(e) => patchForm({ hero_line: e.target.value })} />
          </label>
          <label>
            Phone display
            <input value={form.phone} onChange={(e) => patchForm({ phone: e.target.value })} />
          </label>
          <label>
            Call link (tel:)
            <input value={form.phone_href} onChange={(e) => patchForm({ phone_href: e.target.value })} />
          </label>
          <label className="admin-full">
            WhatsApp link
            <input value={form.whatsapp} onChange={(e) => patchForm({ whatsapp: e.target.value })} />
          </label>
          <label>
            Email (leave blank to hide)
            <input value={form.email} onChange={(e) => patchForm({ email: e.target.value })} />
          </label>
          <label>
            Business address (leave blank to hide)
            <input value={form.address} onChange={(e) => patchForm({ address: e.target.value })} />
          </label>
        </div>

        {brandMsg && (
          <p className={brandMsg.ok ? "admin-success" : "admin-error"} role="status">
            {brandMsg.message}
          </p>
        )}
      </section>

      {/* Section 2: Social links */}
      <section className="admin-panel" id="section-socials">
        <div className="admin-panel-head">
          <h2>Social links (optional)</h2>
          <button
            type="button"
            className="admin-mini-btn is-primary"
            onClick={() => saveSection("socials")}
            disabled={isBusy}
          >
            {pendingKey === "socials" ? "Saving…" : "Save social links"}
          </button>
        </div>

        <div className="admin-form-grid">
          <label>
            Instagram URL
            <input
              placeholder="https://instagram.com/..."
              value={form.social_instagram}
              onChange={(e) => patchForm({ social_instagram: e.target.value })}
            />
          </label>
          <label>
            Facebook URL
            <input
              placeholder="https://facebook.com/..."
              value={form.social_facebook}
              onChange={(e) => patchForm({ social_facebook: e.target.value })}
            />
          </label>
          <label>
            YouTube URL
            <input
              placeholder="https://youtube.com/..."
              value={form.social_youtube}
              onChange={(e) => patchForm({ social_youtube: e.target.value })}
            />
          </label>
        </div>

        {socialsMsg && (
          <p className={socialsMsg.ok ? "admin-success" : "admin-error"} role="status">
            {socialsMsg.message}
          </p>
        )}
      </section>

      {/* Section 3: Safety points */}
      <section className="admin-panel" id="section-safety">
        <div className="admin-panel-head">
          <h2>Safety points</h2>
          <div className="admin-toolbar-actions">
            <button
              type="button"
              className="admin-link-btn"
              onClick={() => {
                setForm((prev) => ({
                  ...prev,
                  safety_points: [
                    ...prev.safety_points,
                    { id: `point-${Date.now().toString(36)}`, text: "", placement: "safety" }
                  ]
                }));
                setDirty(true);
              }}
            >
              + Add point
            </button>
            <button
              type="button"
              className="admin-mini-btn is-primary"
              onClick={() => saveSection("safety")}
              disabled={isBusy}
            >
              {pendingKey === "safety" ? "Saving…" : "Save safety points"}
            </button>
          </div>
        </div>

        <div className="admin-days-list">
          {form.safety_points.map((pt, idx) => (
            <div key={pt.id} className="admin-day-card">
              <div className="admin-form-grid">
                <label className="admin-full">
                  Statement
                  <input value={pt.text} onChange={(e) => updatePoint(idx, { text: e.target.value })} />
                </label>
                <label>
                  Section
                  <select
                    value={pt.placement}
                    onChange={(e) => updatePoint(idx, { placement: e.target.value as "safety" | "parent" })}
                  >
                    <option value="safety">Safety checklist</option>
                    <option value="parent">Parent communication</option>
                  </select>
                </label>
                <div className="admin-inline-end">
                  <button
                    type="button"
                    className="admin-mini-btn is-danger"
                    onClick={() => {
                      setForm((prev) => ({
                        ...prev,
                        safety_points: prev.safety_points.filter((_, i) => i !== idx)
                      }));
                      setDirty(true);
                    }}
                  >
                    Remove
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {safetyMsg && (
          <p className={safetyMsg.ok ? "admin-success" : "admin-error"} role="status">
            {safetyMsg.message}
          </p>
        )}
      </section>
    </div>
  );
}
