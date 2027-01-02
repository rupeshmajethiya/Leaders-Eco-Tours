"use client";

import { useState, type ReactNode } from "react";

export type SettingsTabKey =
  | "homepage"
  | "footer"
  | "brand"
  | "navigation"
  | "safety"
  | "faqs";

const TABS: { key: SettingsTabKey; label: string }[] = [
  { key: "homepage", label: "Homepage" },
  { key: "footer", label: "Footer" },
  { key: "brand", label: "Brand & Contact" },
  { key: "navigation", label: "Navigation" },
  { key: "safety", label: "Safety" },
  { key: "faqs", label: "FAQs" }
];

export function SettingsTabs({
  homepage,
  footer,
  faqs,
  editor
}: {
  homepage: ReactNode;
  footer: ReactNode;
  faqs: ReactNode;
  editor: ReactNode;
}) {
  const [active, setActive] = useState<SettingsTabKey>("homepage");

  return (
    <div className="admin-settings-tabs" data-active-tab={active}>
      <nav
        className="admin-settings-tabbar"
        role="tablist"
        aria-label="Settings categories"
      >
        {TABS.map((tab) => {
          const isActive = active === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`admin-settings-tab${isActive ? " is-active" : ""}`}
              onClick={() => setActive(tab.key)}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>

      <div className="admin-stack admin-settings-pane" data-pane="homepage">
        {homepage}
      </div>

      <div className="admin-stack admin-settings-pane" data-pane="footer">
        {footer}
      </div>

      <div className="admin-stack admin-settings-pane" data-pane="faqs">
        {faqs}
      </div>

      <div className="admin-stack admin-settings-pane" data-pane="editor">
        {editor}
      </div>
    </div>
  );
}
