"use client";
import { useState } from "react";
import type { HeadingStyle, PageBlock } from "@/lib/admin/page-blocks";

type HeadingBlock = Extract<
  PageBlock,
  { type: "heading" | "itinerary" | "faq" | "cards" | "cta" }
>;

function getBlockHeadingText(block: HeadingBlock): string {
  return block.type === "heading" ? block.text : block.heading;
}

function isHeadingBlock(block: PageBlock): block is HeadingBlock {
  return (
    block.type === "heading" ||
    block.type === "itinerary" ||
    block.type === "faq" ||
    block.type === "cards" ||
    block.type === "cta"
  );
}

export function HeadingStylePanel({
  blocks,
  onUpdateStyle
}: {
  blocks: PageBlock[];
  onUpdateStyle: (blockId: string, style: HeadingStyle | undefined) => void;
}) {
  const headingBlocks = blocks.filter(
    (b): b is HeadingBlock => isHeadingBlock(b) && getBlockHeadingText(b).trim().length > 0
  );
  const [selectedId, setSelectedId] = useState<string>(headingBlocks[0]?.id ?? "");

  if (headingBlocks.length === 0) return null;

  const activeBlock =
    headingBlocks.find((b) => b.id === selectedId) ?? headingBlocks[0];
  const style: HeadingStyle = activeBlock.headingStyle ?? {};
  const previewText = getBlockHeadingText(activeBlock);

  function patch(partial: Partial<HeadingStyle>) {
    onUpdateStyle(activeBlock.id, { ...style, ...partial });
  }

  return (
    <section className="admin-panel" id="section-heading-styles">
      <div className="admin-panel-head">
        <h2>Section Heading Formatting</h2>
        <button
          type="button"
          className="admin-mini-btn"
          onClick={() => onUpdateStyle(activeBlock.id, undefined)}
        >
          Reset to Default
        </button>
      </div>
      <p className="admin-muted">
        Customize typography independently for each section heading on this page. Click <strong>Save</strong> below to publish changes.
      </p>

      <label style={{ display: "flex", flexDirection: "column", gap: "0.35rem", marginBottom: "1rem" }}>
        Select heading
        <select
          value={activeBlock.id}
          onChange={(e) => setSelectedId(e.target.value)}
        >
          {headingBlocks.map((b) => (
            <option key={b.id} value={b.id}>
              {getBlockHeadingText(b)} ({b.type})
            </option>
          ))}
        </select>
      </label>

      <div className="admin-form-grid">
        <label>
          Font size — desktop (px)
          <input
            type="number"
            min={14}
            max={72}
            step={1}
            placeholder="Default"
            value={style.fontSizeDesktop ?? ""}
            onChange={(e) =>
              patch({
                fontSizeDesktop: e.target.value ? Number(e.target.value) : undefined
              })
            }
          />
        </label>
        <label>
          Font size — mobile (px)
          <input
            type="number"
            min={14}
            max={56}
            step={1}
            placeholder="Default"
            value={style.fontSizeMobile ?? ""}
            onChange={(e) =>
              patch({
                fontSizeMobile: e.target.value ? Number(e.target.value) : undefined
              })
            }
          />
        </label>
        <label>
          Font weight
          <select
            value={style.fontWeight ?? ""}
            onChange={(e) =>
              patch({
                fontWeight: (e.target.value || undefined) as HeadingStyle["fontWeight"]
              })
            }
          >
            <option value="">Default</option>
            <option value="400">Regular (400)</option>
            <option value="500">Medium (500)</option>
            <option value="600">Semibold (600)</option>
            <option value="700">Bold (700)</option>
          </select>
        </label>
        <label>
          Text alignment
          <select
            value={style.textAlign ?? ""}
            onChange={(e) =>
              patch({
                textAlign: (e.target.value || undefined) as HeadingStyle["textAlign"]
              })
            }
          >
            <option value="">Default</option>
            <option value="left">Left</option>
            <option value="center">Centre</option>
            <option value="right">Right</option>
          </select>
        </label>
        <label>
          Font colour
          <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
            <input
              type="color"
              value={style.color ?? "#133327"}
              onChange={(e) => patch({ color: e.target.value })}
              style={{ width: "48px", height: "38px", padding: "2px", cursor: "pointer" }}
            />
            <input
              type="text"
              placeholder="#133327"
              value={style.color ?? ""}
              onChange={(e) =>
                patch({
                  color: /^#[0-9a-fA-F]{6}$/.test(e.target.value.trim())
                    ? e.target.value.trim()
                    : undefined
                })
              }
            />
          </div>
        </label>
        <label>
          Letter spacing (em)
          <input
            type="number"
            min={-0.1}
            max={0.3}
            step={0.01}
            placeholder="0"
            value={style.letterSpacing ?? ""}
            onChange={(e) =>
              patch({
                letterSpacing: e.target.value !== "" ? Number(e.target.value) : undefined
              })
            }
          />
        </label>
      </div>

      <div
        style={{
          marginTop: "1rem",
          padding: "1rem",
          borderRadius: "0.5rem",
          border: "1px dashed rgba(27, 69, 53, 0.25)",
          background: "#ffffff"
        }}
      >
        <div className="admin-muted" style={{ fontSize: "0.8rem", marginBottom: "0.4rem" }}>
          Live Preview
        </div>
        <div
          style={{
            fontFamily: "var(--font-display), sans-serif",
            fontSize: style.fontSizeDesktop ? `${style.fontSizeDesktop}px` : "1.85rem",
            fontWeight: style.fontWeight ? Number(style.fontWeight) : 700,
            color: style.color ?? "#133327",
            textAlign: style.textAlign ?? "left",
            letterSpacing:
              style.letterSpacing !== undefined ? `${style.letterSpacing}em` : undefined,
            lineHeight: 1.2
          }}
        >
          {previewText}
        </div>
      </div>
    </section>
  );
}
