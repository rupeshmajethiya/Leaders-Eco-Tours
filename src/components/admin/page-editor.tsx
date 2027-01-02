"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { archivePageAction, savePageAction } from "@/app/admin/stage3-actions";
import type { ActionState } from "@/app/admin/actions";
import type { HeadingStyle, PageBlock } from "@/lib/admin/page-blocks";
import { HeadingStylePanel } from "./heading-style-panel";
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

export function PageEditor({
  initial,
  media
}: {
  initial: PageEditModel;
  media: MediaOption[];
}) {
  const router = useRouter();
  const [slug, setSlug] = useState(initial.slug);
  const [title, setTitle] = useState(initial.title);
  const [seoTitle, setSeoTitle] = useState(initial.seo_title);
  const [seoDesc, setSeoDesc] = useState(initial.seo_description);
  const [status, setStatus] = useState<"draft" | "published" | "archived">(initial.status);
  const [blocks, setBlocks] = useState<PageBlock[]>(initial.blocks);
  const [newType, setNewType] = useState<PageBlock["type"]>("text");
  const [msg, setMsg] = useState<ActionState | null>(null);
  const [pending, startTransition] = useTransition();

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

      <section className="admin-panel">
        <div className="admin-panel-head">
          <h2>Page details</h2>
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
            SEO title (optional)
            <input value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} maxLength={160} />
          </label>
          <label>
            Status
            <select value={status} onChange={(e) => setStatus(e.target.value as "draft" | "published" | "archived")}>
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="archived">Archived</option>
            </select>
          </label>
          <label className="admin-full">
            SEO description (optional)
            <input value={seoDesc} onChange={(e) => setSeoDesc(e.target.value)} maxLength={320} />
          </label>
        </div>
      </section>

      <section className="admin-panel">
        <div className="admin-panel-head">
          <h2>Content blocks</h2>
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
            <button type="button" className="admin-link-btn" onClick={() => setBlocks((p) => [...p, createBlock(newType)])}>
              + Add block
            </button>
            <button type="submit" className="admin-mini-btn is-primary" disabled={pending}>
              {pending ? "Saving…" : "Save blocks"}
            </button>
          </div>
        </div>

        {slug === "about-us" && (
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

        {blocks.length === 0 ? (
          <p className="admin-muted">No blocks added yet. Choose a block type above and click Add block.</p>
        ) : (
          <div className="admin-days-list">
            {blocks.map((block, idx) => (
              <div key={block.id} className="admin-day-card">
                <div className="admin-day-head">
                  <strong>{idx + 1}. {block.type}</strong>
                  <div className="admin-day-btns">
                    <button type="button" className="admin-mini-btn" onClick={() => moveBlock(idx, -1)} disabled={idx === 0}>↑</button>
                    <button type="button" className="admin-mini-btn" onClick={() => moveBlock(idx, 1)} disabled={idx === blocks.length - 1}>↓</button>
                    <button type="button" className="admin-mini-btn is-danger" onClick={() => setBlocks((p) => p.filter((_, i) => i !== idx))}>Remove</button>
                  </div>
                </div>

                {block.type === "heading" && (
                  <div className="admin-form-grid">
                    <label className="admin-full">Heading text<input value={block.text} onChange={(e) => updateBlock(idx, { ...block, text: e.target.value })} /></label>
                    <label>Size<select value={block.level} onChange={(e) => updateBlock(idx, { ...block, level: e.target.value as "h2" | "h3" })}><option value="h2">Large (H2)</option><option value="h3">Medium (H3)</option></select></label>
                    <label>Subtitle (optional)<input value={block.subtitle} onChange={(e) => updateBlock(idx, { ...block, subtitle: e.target.value })} /></label>
                  </div>
                )}

                {block.type === "text" && (
                  <div className="admin-form-grid">
                    <label className="admin-full">Plain text (separate paragraphs with a blank line)<textarea rows={5} value={block.body} onChange={(e) => updateBlock(idx, { ...block, body: e.target.value })} /></label>
                  </div>
                )}

                {block.type === "photo" && (
                  <div className="admin-form-grid">
                    <label className="admin-full">Photo
                      <select value={block.mediaId} onChange={(e) => updateBlock(idx, { ...block, mediaId: e.target.value })}>
                        <option value="">Choose photo</option>
                        {media.map((m) => <option key={m.id} value={m.id}>{m.alt}</option>)}
                      </select>
                    </label>
                    <label className="admin-full">Caption (optional)<input value={block.caption} onChange={(e) => updateBlock(idx, { ...block, caption: e.target.value })} /></label>
                  </div>
                )}

                {block.type === "gallery" && (
                  <div className="admin-checks">
                    <span className="admin-muted">Tick photos to show in this gallery:</span>
                    {media.map((m) => {
                      const checked = block.mediaIds.includes(m.id);
                      return (
                        <label key={m.id}>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              updateBlock(idx, {
                                ...block,
                                mediaIds: checked
                                  ? block.mediaIds.filter((x) => x !== m.id)
                                  : [...block.mediaIds, m.id]
                              })
                            }
                          />
                          <span>{m.alt}</span>
                        </label>
                      );
                    })}
                  </div>
                )}

                {block.type === "itinerary" && (
                  <div className="admin-stack">
                    <div className="admin-form-grid">
                      <label className="admin-full">Section heading<input value={block.heading} onChange={(e) => updateBlock(idx, { ...block, heading: e.target.value })} /></label>
                    </div>
                    {block.items.map((item, j) => (
                      <div key={j} className="admin-form-grid">
                        <label>Day #<input type="number" min={1} value={item.day} onChange={(e) => updateBlock(idx, { ...block, items: block.items.map((x, k) => k === j ? { ...x, day: Number(e.target.value) } : x) })} /></label>
                        <label>Title<input value={item.title} onChange={(e) => updateBlock(idx, { ...block, items: block.items.map((x, k) => k === j ? { ...x, title: e.target.value } : x) })} /></label>
                        <label className="admin-full">Details<textarea rows={2} value={item.text} onChange={(e) => updateBlock(idx, { ...block, items: block.items.map((x, k) => k === j ? { ...x, text: e.target.value } : x) })} /></label>
                      </div>
                    ))}
                    <button type="button" className="admin-mini-btn" onClick={() => updateBlock(idx, { ...block, items: [...block.items, { day: block.items.length + 1, title: "", text: "" }] })}>+ Add day</button>
                  </div>
                )}

                {block.type === "faq" && (
                  <div className="admin-stack">
                    <div className="admin-form-grid">
                      <label className="admin-full">Section heading<input value={block.heading} onChange={(e) => updateBlock(idx, { ...block, heading: e.target.value })} /></label>
                    </div>
                    {block.items.map((item, j) => (
                      <div key={j} className="admin-form-grid">
                        <label className="admin-full">Question<input value={item.question} onChange={(e) => updateBlock(idx, { ...block, items: block.items.map((x, k) => k === j ? { ...x, question: e.target.value } : x) })} /></label>
                        <label className="admin-full">Answer<textarea rows={2} value={item.answer} onChange={(e) => updateBlock(idx, { ...block, items: block.items.map((x, k) => k === j ? { ...x, answer: e.target.value } : x) })} /></label>
                      </div>
                    ))}
                    <button type="button" className="admin-mini-btn" onClick={() => updateBlock(idx, { ...block, items: [...block.items, { question: "", answer: "" }] })}>+ Add question</button>
                  </div>
                )}

                {block.type === "cards" && (
                  <div className="admin-stack">
                    <div className="admin-form-grid">
                      <label>Section heading<input value={block.heading} onChange={(e) => updateBlock(idx, { ...block, heading: e.target.value })} /></label>
                      <label>Columns<select value={block.columns} onChange={(e) => updateBlock(idx, { ...block, columns: e.target.value as "2" | "3" })}><option value="3">3 columns</option><option value="2">2 columns</option></select></label>
                      <label className="admin-full">Subtitle (optional)<input value={block.subtitle} onChange={(e) => updateBlock(idx, { ...block, subtitle: e.target.value })} /></label>
                    </div>
                    {block.items.map((item, j) => (
                      <div key={j} className="admin-form-grid">
                        <label className="admin-full">Card title<input value={item.title} onChange={(e) => updateBlock(idx, { ...block, items: block.items.map((x, k) => k === j ? { ...x, title: e.target.value } : x) })} /></label>
                        <label className="admin-full">Description<textarea rows={2} value={item.text} onChange={(e) => updateBlock(idx, { ...block, items: block.items.map((x, k) => k === j ? { ...x, text: e.target.value } : x) })} /></label>
                      </div>
                    ))}
                    <div className="admin-toolbar-actions">
                      <button type="button" className="admin-mini-btn" onClick={() => updateBlock(idx, { ...block, items: [...block.items, { title: "", text: "" }] })}>+ Add card</button>
                      {block.items.length > 1 && (
                        <button type="button" className="admin-mini-btn is-danger" onClick={() => updateBlock(idx, { ...block, items: block.items.slice(0, -1) })}>Remove last</button>
                      )}
                    </div>
                  </div>
                )}

                {block.type === "cta" && (
                  <div className="admin-form-grid">
                    <label className="admin-full">Heading<input value={block.heading} onChange={(e) => updateBlock(idx, { ...block, heading: e.target.value })} /></label>
                    <label className="admin-full">Description<textarea rows={2} value={block.text} onChange={(e) => updateBlock(idx, { ...block, text: e.target.value })} /></label>
                    <label>Button label<input value={block.buttonLabel} onChange={(e) => updateBlock(idx, { ...block, buttonLabel: e.target.value })} /></label>
                    <label>Button link<input value={block.buttonHref} onChange={(e) => updateBlock(idx, { ...block, buttonHref: e.target.value })} placeholder="/#contact" /></label>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {msg && <p className={msg.ok ? "admin-success" : "admin-error"} role="status">{msg.message}</p>}
      <div>
        <button type="submit" className="button" disabled={pending}>
          {pending ? "Saving page…" : "Save page"}
        </button>
      </div>
    </form>
  );
}
