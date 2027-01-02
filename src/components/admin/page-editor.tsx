"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { archivePageAction, savePageAction } from "@/app/admin/stage3-actions";
import type { ActionState } from "@/app/admin/actions";
import type { HeadingStyle, PageBlock } from "@/lib/admin/page-blocks";
import { HeadingStylePanel } from "./heading-style-panel";
import { RichTextEditor } from "./rich-text-editor";
import type { MediaOption } from "./media-option";

export type PageEditModel = {
  id?: string;
  slug: string;
  title: string;
  seo_title: string;
  seo_description: string;
  status: "draft" | "published" | "archived";
  blocks: PageBlock[];
};

type PageTabKey = "basics" | "content" | "editor" | "styling" | "seo";

const PAGE_TABS: { key: PageTabKey; label: string }[] = [
  { key: "basics", label: "Basics" },
  { key: "content", label: "Content & Sections" },
  { key: "editor", label: "Text & Media" },
  { key: "styling", label: "Styling" },
  { key: "seo", label: "SEO" }
];

const makeId = () => `blk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

function createBlock(type: PageBlock["type"]): PageBlock {
  const id = makeId();
  switch (type) {
    case "heading": return { id, type, text: "", level: "h2", subtitle: "" };
    case "text": return { id, type, body: "" };
    case "photo": return { id, type, mediaId: "", caption: "" };
    case "gallery": return { id, type, mediaIds: [] };
    case "itinerary": return { id, type, heading: "Itinerary", items: [{ day: 1, title: "", text: "" }] };
    case "faq": return { id, type, heading: "Frequently asked questions", items: [{ question: "", answer: "" }] };
    case "cards": return { id, type, heading: "", subtitle: "", columns: "3", items: [{ title: "", text: "" }] };
    case "cta": return { id, type, heading: "", text: "", buttonLabel: "Enquire now", buttonHref: "/#enquire-form" };
  }
}

function blockSummary(block: PageBlock): string {
  switch (block.type) {
    case "heading": return block.text || "Untitled heading";
    case "text": return block.body.replace(/<[^>]+>/g, " ").trim().slice(0, 70) || "Empty text block";
    case "photo": return block.caption || (block.mediaId ? "Selected photo" : "No photo selected");
    case "gallery": return `${block.mediaIds.length} photo(s)`;
    case "itinerary": return block.heading || `${block.items.length} day(s)`;
    case "faq": return block.heading || `${block.items.length} question(s)`;
    case "cards": return block.heading || `${block.items.length} card(s)`;
    case "cta": return block.heading || block.buttonLabel || "Call to action";
  }
}

export function PageEditor({
  initial,
  media
}: {
  initial: PageEditModel;
  media: MediaOption[];
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<PageTabKey>("basics");
  const [slug, setSlug] = useState(initial.slug);
  const [title, setTitle] = useState(initial.title);
  const [seoTitle, setSeoTitle] = useState(initial.seo_title);
  const [seoDesc, setSeoDesc] = useState(initial.seo_description);
  const [status, setStatus] = useState<"draft" | "published" | "archived">(initial.status);
  const [blocks, setBlocks] = useState<PageBlock[]>(initial.blocks);
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(initial.blocks[0]?.id ?? null);
  const [newType, setNewType] = useState<PageBlock["type"]>("text");
  const [msg, setMsg] = useState<ActionState | null>(null);
  const [pending, startTransition] = useTransition();

  const selectedIndex = selectedBlockId ? blocks.findIndex((b) => b.id === selectedBlockId) : -1;
  const selectedBlock = selectedIndex >= 0 ? blocks[selectedIndex] : null;
  const headingStyleBlocks = blocks.filter(
    (b) => b.type === "heading" || b.type === "itinerary" || b.type === "faq" || b.type === "cards" || b.type === "cta"
  );

  const updateBlock = (idx: number, next: PageBlock) => {
    setBlocks((prev) => prev.map((b, i) => (i === idx ? next : b)));
  };

  const moveBlock = (idx: number, dir: -1 | 1) => {
    setBlocks((prev) => {
      const next = [...prev];
      const swap = idx + dir;
      if (swap < 0 || swap >= next.length) return prev;
      [next[idx], next[swap]] = [next[swap], next[idx]];
      return next;
    });
  };

  const addBlock = () => {
    const created = createBlock(newType);
    setBlocks((prev) => [...prev, created]);
    setSelectedBlockId(created.id);
    setMsg(null);
  };

  const removeBlock = (idx: number) => {
    const removed = blocks[idx];
    setBlocks((prev) => prev.filter((_, i) => i !== idx));
    if (removed && removed.id === selectedBlockId) {
      const remaining = blocks.filter((_, i) => i !== idx);
      setSelectedBlockId(remaining[0]?.id ?? null);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await savePageAction({
        id: initial.id,
        slug,
        title,
        seo_title: seoTitle,
        seo_description: seoDesc,
        status,
        blocks
      });
      setMsg(res);
      if (res.ok) router.refresh();
    });
  };

  const handleArchive = () => {
    if (!initial.id) return;
    if (!window.confirm(`Archive "/${slug}"?`)) return;
    startTransition(async () => {
      const res = await archivePageAction(initial.id!);
      if (res.ok) router.push("/admin/pages");
      else setMsg(res);
    });
  };

  return (
    <form onSubmit={handleSave} className="admin-stack">
      <div className="admin-sticky-bar">
        <div className="admin-sticky-info">
          <Link href="/admin/pages" className="admin-link-btn">← All pages</Link>
          {initial.id && (
            <Link href={`/admin/preview/pages/${initial.id}`} className="admin-link-btn" target="_blank">
              Preview ↗
            </Link>
          )}
          {initial.id && status === "published" && (
            <Link href={`/${slug}`} className="admin-link-btn" target="_blank">
              View live ↗
            </Link>
          )}
        </div>
        <div className="admin-toolbar-actions">
          <button type="submit" className="button" disabled={pending}>
            {pending ? "Saving…" : "Save page"}
          </button>
          {initial.id && (
            <button type="button" className="admin-danger-btn" onClick={handleArchive} disabled={pending}>
              Archive
            </button>
          )}
        </div>
      </div>

      {msg && <p className={msg.ok ? "admin-success" : "admin-error"} role="status">{msg.message}</p>}

      <div className="admin-page-tabs" data-active-page-tab={activeTab}>
        <nav className="admin-settings-tabbar" role="tablist" aria-label="Page editor sections">
          {PAGE_TABS.map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`admin-settings-tab${isActive ? " is-active" : ""}`}
                onClick={() => setActiveTab(tab.key)}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* 1. Basics */}
        <section className="admin-panel" data-page-tab="basics">
          <div className="admin-panel-head">
            <h2>Page basics</h2>
            <button type="submit" className="admin-mini-btn is-primary" disabled={pending}>
              {pending ? "Saving…" : "Save details"}
            </button>
          </div>
          <div className="admin-form-grid">
            <label>
              Page title
              <input value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={160} />
            </label>
            <label>
              URL slug
              <input value={slug} onChange={(e) => setSlug(e.target.value.toLowerCase())} required placeholder="e.g. terms-and-conditions" />
            </label>
            <label>
              Status
              <select value={status} onChange={(e) => setStatus(e.target.value as "draft" | "published" | "archived")}>
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
              </select>
            </label>
          </div>
        </section>

        {/* 2. Content & Sections */}
        <section className="admin-panel" data-page-tab="content">
          <div className="admin-panel-head">
            <h2>Content &amp; Sections ({blocks.length}/60)</h2>
            <div className="admin-toolbar-actions">
              <select aria-label="Block type" value={newType} onChange={(e) => setNewType(e.target.value as PageBlock["type"])}>
                <option value="heading">Heading</option>
                <option value="text">Text</option>
                <option value="photo">Photo</option>
                <option value="gallery">Gallery</option>
                <option value="itinerary">Itinerary</option>
                <option value="faq">FAQ</option>
                <option value="cards">Cards / List</option>
                <option value="cta">Call to action</option>
              </select>
              <button type="button" className="admin-link-btn" onClick={addBlock} disabled={blocks.length >= 60}>
                + Add block
              </button>
            </div>
          </div>

          {blocks.length === 0 ? (
            <p className="admin-muted">No blocks added yet. Choose a block type above and click Add block.</p>
          ) : (
            <div className="admin-days-list">
              {blocks.map((block, idx) => {
                const isSelected = block.id === selectedBlockId;
                return (
                  <div
                    key={block.id}
                    className="admin-day-card"
                    style={isSelected ? { borderColor: "#1b4535", boxShadow: "0 0 0 1px #1b4535" } : undefined}
                  >
                    <div className="admin-day-head">
                      <button
                        type="button"
                        onClick={() => setSelectedBlockId(block.id)}
                        style={{ background: "transparent", border: 0, padding: 0, textAlign: "left", cursor: "pointer", flex: 1 }}
                      >
                        <strong>{idx + 1}. {block.type}</strong>
                        <span className="admin-muted" style={{ display: "block", fontSize: "0.85rem", fontWeight: 400 }}>
                          {blockSummary(block)}
                        </span>
                      </button>
                      <div className="admin-day-btns">
                        <button
                          type="button"
                          className="admin-mini-btn is-primary"
                          onClick={() => {
                            setSelectedBlockId(block.id);
                            setActiveTab("editor");
                          }}
                        >
                          Edit
                        </button>
                        <button type="button" className="admin-mini-btn" onClick={() => moveBlock(idx, -1)} disabled={idx === 0}>↑</button>
                        <button type="button" className="admin-mini-btn" onClick={() => moveBlock(idx, 1)} disabled={idx === blocks.length - 1}>↓</button>
                        <button type="button" className="admin-mini-btn is-danger" onClick={() => removeBlock(idx)}>Remove</button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* 3. Text & Media */}
        <section className="admin-panel" data-page-tab="editor">
          <div className="admin-panel-head">
            <h2>
              Text &amp; Media
              {selectedBlock ? ` — ${selectedIndex + 1}. ${selectedBlock.type}` : ""}
            </h2>
            {blocks.length > 0 && (
              <select
                aria-label="Select block to edit"
                value={selectedBlockId ?? ""}
                onChange={(e) => setSelectedBlockId(e.target.value || null)}
              >
                {blocks.map((b, i) => (
                  <option key={b.id} value={b.id}>
                    {i + 1}. {b.type} — {blockSummary(b).slice(0, 32)}
                  </option>
                ))}
              </select>
            )}
          </div>

          {!selectedBlock ? (
            <p className="admin-muted">
              Select a block in <strong>Content &amp; Sections</strong> (or add one there) to edit its text and media here.
            </p>
          ) : (
            <div className="admin-stack">
              {selectedBlock.type === "heading" && (
                <div className="admin-form-grid">
                  <label className="admin-full">Heading text<input value={selectedBlock.text} onChange={(e) => updateBlock(selectedIndex, { ...selectedBlock, text: e.target.value })} /></label>
                  <label>Size<select value={selectedBlock.level} onChange={(e) => updateBlock(selectedIndex, { ...selectedBlock, level: e.target.value as "h2" | "h3" })}><option value="h2">Large (H2)</option><option value="h3">Medium (H3)</option></select></label>
                  <label>Subtitle (optional)<input value={selectedBlock.subtitle} onChange={(e) => updateBlock(selectedIndex, { ...selectedBlock, subtitle: e.target.value })} /></label>
                </div>
              )}

              {selectedBlock.type === "text" && (
                <div className="admin-stack">
                  <span className="admin-muted" style={{ fontSize: "0.85rem" }}>
                    Rich text content (supports bold, italic, lists, headings, and links; existing plain text is preserved):
                  </span>
                  <RichTextEditor
                    value={selectedBlock.body}
                    onChange={(html) => updateBlock(selectedIndex, { ...selectedBlock, body: html })}
                  />
                </div>
              )}

              {selectedBlock.type === "photo" && (
                <div className="admin-form-grid">
                  <label className="admin-full">Photo
                    <select value={selectedBlock.mediaId} onChange={(e) => updateBlock(selectedIndex, { ...selectedBlock, mediaId: e.target.value })}>
                      <option value="">Choose photo</option>
                      {media.map((m) => <option key={m.id} value={m.id}>{m.alt}</option>)}
                    </select>
                  </label>
                  <label className="admin-full">Caption (optional)<input value={selectedBlock.caption} onChange={(e) => updateBlock(selectedIndex, { ...selectedBlock, caption: e.target.value })} /></label>
                </div>
              )}

              {selectedBlock.type === "gallery" && (
                <div className="admin-checks">
                  <span className="admin-muted">Tick photos to show in this gallery:</span>
                  {media.map((m) => {
                    const checked = selectedBlock.mediaIds.includes(m.id);
                    return (
                      <label key={m.id}>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            updateBlock(selectedIndex, {
                              ...selectedBlock,
                              mediaIds: checked
                                ? selectedBlock.mediaIds.filter((x) => x !== m.id)
                                : [...selectedBlock.mediaIds, m.id]
                            })
                          }
                        />
                        <span>{m.alt}</span>
                      </label>
                    );
                  })}
                </div>
              )}

              {selectedBlock.type === "itinerary" && (
                <div className="admin-stack">
                  <div className="admin-form-grid">
                    <label className="admin-full">Section heading<input value={selectedBlock.heading} onChange={(e) => updateBlock(selectedIndex, { ...selectedBlock, heading: e.target.value })} /></label>
                  </div>
                  {selectedBlock.items.map((item, j) => (
                    <div key={j} className="admin-form-grid">
                      <label>Day #<input type="number" min={1} value={item.day} onChange={(e) => updateBlock(selectedIndex, { ...selectedBlock, items: selectedBlock.items.map((x, k) => k === j ? { ...x, day: Number(e.target.value) } : x) })} /></label>
                      <label>Title<input value={item.title} onChange={(e) => updateBlock(selectedIndex, { ...selectedBlock, items: selectedBlock.items.map((x, k) => k === j ? { ...x, title: e.target.value } : x) })} /></label>
                      <label className="admin-full">Details<textarea rows={2} value={item.text} onChange={(e) => updateBlock(selectedIndex, { ...selectedBlock, items: selectedBlock.items.map((x, k) => k === j ? { ...x, text: e.target.value } : x) })} /></label>
                    </div>
                  ))}
                  <button type="button" className="admin-mini-btn" onClick={() => updateBlock(selectedIndex, { ...selectedBlock, items: [...selectedBlock.items, { day: selectedBlock.items.length + 1, title: "", text: "" }] })}>+ Add day</button>
                </div>
              )}

              {selectedBlock.type === "faq" && (
                <div className="admin-stack">
                  <div className="admin-form-grid">
                    <label className="admin-full">Section heading<input value={selectedBlock.heading} onChange={(e) => updateBlock(selectedIndex, { ...selectedBlock, heading: e.target.value })} /></label>
                  </div>
                  {selectedBlock.items.map((item, j) => (
                    <div key={j} className="admin-form-grid">
                      <label className="admin-full">Question<input value={item.question} onChange={(e) => updateBlock(selectedIndex, { ...selectedBlock, items: selectedBlock.items.map((x, k) => k === j ? { ...x, question: e.target.value } : x) })} /></label>
                      <label className="admin-full">Answer<textarea rows={2} value={item.answer} onChange={(e) => updateBlock(selectedIndex, { ...selectedBlock, items: selectedBlock.items.map((x, k) => k === j ? { ...x, answer: e.target.value } : x) })} /></label>
                    </div>
                  ))}
                  <button type="button" className="admin-mini-btn" onClick={() => updateBlock(selectedIndex, { ...selectedBlock, items: [...selectedBlock.items, { question: "", answer: "" }] })}>+ Add question</button>
                </div>
              )}

              {selectedBlock.type === "cards" && (
                <div className="admin-stack">
                  <div className="admin-form-grid">
                    <label>Section heading<input value={selectedBlock.heading} onChange={(e) => updateBlock(selectedIndex, { ...selectedBlock, heading: e.target.value })} /></label>
                    <label>Columns<select value={selectedBlock.columns} onChange={(e) => updateBlock(selectedIndex, { ...selectedBlock, columns: e.target.value as "2" | "3" })}><option value="3">3 columns</option><option value="2">2 columns</option></select></label>
                    <label className="admin-full">Subtitle (optional)<input value={selectedBlock.subtitle} onChange={(e) => updateBlock(selectedIndex, { ...selectedBlock, subtitle: e.target.value })} /></label>
                  </div>
                  {selectedBlock.items.map((item, j) => (
                    <div key={j} className="admin-form-grid">
                      <label className="admin-full">Card title<input value={item.title} onChange={(e) => updateBlock(selectedIndex, { ...selectedBlock, items: selectedBlock.items.map((x, k) => k === j ? { ...x, title: e.target.value } : x) })} /></label>
                      <label className="admin-full">Description<textarea rows={2} value={item.text} onChange={(e) => updateBlock(selectedIndex, { ...selectedBlock, items: selectedBlock.items.map((x, k) => k === j ? { ...x, text: e.target.value } : x) })} /></label>
                    </div>
                  ))}
                  <div className="admin-toolbar-actions">
                    <button type="button" className="admin-mini-btn" onClick={() => updateBlock(selectedIndex, { ...selectedBlock, items: [...selectedBlock.items, { title: "", text: "" }] })}>+ Add card</button>
                    {selectedBlock.items.length > 1 && (
                      <button type="button" className="admin-mini-btn is-danger" onClick={() => updateBlock(selectedIndex, { ...selectedBlock, items: selectedBlock.items.slice(0, -1) })}>Remove last</button>
                    )}
                  </div>
                </div>
              )}

              {selectedBlock.type === "cta" && (
                <div className="admin-form-grid">
                  <label className="admin-full">Heading<input value={selectedBlock.heading} onChange={(e) => updateBlock(selectedIndex, { ...selectedBlock, heading: e.target.value })} /></label>
                  <label className="admin-full">Description<textarea rows={2} value={selectedBlock.text} onChange={(e) => updateBlock(selectedIndex, { ...selectedBlock, text: e.target.value })} /></label>
                  <label>Button label<input value={selectedBlock.buttonLabel} onChange={(e) => updateBlock(selectedIndex, { ...selectedBlock, buttonLabel: e.target.value })} /></label>
                  <label>Button link<input value={selectedBlock.buttonHref} onChange={(e) => updateBlock(selectedIndex, { ...selectedBlock, buttonHref: e.target.value })} placeholder="/#contact" /></label>
                </div>
              )}
            </div>
          )}
        </section>

        {/* 4. Styling */}
        <section className="admin-panel" data-page-tab="styling">
          <div className="admin-panel-head">
            <h2>Styling</h2>
          </div>
          {headingStyleBlocks.length === 0 ? (
            <p className="admin-muted">
              No heading-capable blocks exist on this page yet. Add a Heading, Itinerary, FAQ, Cards, or CTA block to customise its heading style.
            </p>
          ) : (
            <HeadingStylePanel
              blocks={blocks}
              onUpdateStyle={(blockId, nextStyle: HeadingStyle | undefined) => {
                setBlocks((prev) =>
                  prev.map((b) =>
                    b.id === blockId ? ({ ...b, headingStyle: nextStyle } as PageBlock) : b
                  )
                );
                setMsg(null);
              }}
            />
          )}
        </section>

        {/* 5. SEO */}
        <section className="admin-panel" data-page-tab="seo">
          <div className="admin-panel-head">
            <h2>SEO</h2>
            <button type="submit" className="admin-mini-btn is-primary" disabled={pending}>
              {pending ? "Saving…" : "Save SEO"}
            </button>
          </div>
          <div className="admin-form-grid">
            <label className="admin-full">
              SEO title (optional)
              <input value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} maxLength={160} />
            </label>
            <label className="admin-full">
              SEO description (optional)
              <textarea rows={3} value={seoDesc} onChange={(e) => setSeoDesc(e.target.value)} maxLength={320} />
            </label>
          </div>
        </section>
      </div>

      <div>
        <button type="submit" className="button" disabled={pending}>
          {pending ? "Saving page…" : "Save page"}
        </button>
      </div>
    </form>
  );
}
