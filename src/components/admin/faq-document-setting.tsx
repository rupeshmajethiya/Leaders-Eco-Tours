"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveFaqDocumentUrlAction, type ActionState } from "@/app/admin/actions";

export function FaqDocumentSetting({ initialUrl }: { initialUrl: string }) {
  const router = useRouter();
  const [url, setUrl] = useState(initialUrl);
  const [status, setStatus] = useState<ActionState | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSave() {
    setStatus(null);
    startTransition(async () => {
      try {
        const res = await saveFaqDocumentUrlAction(url.trim());
        setStatus(res);
        if (res.ok) router.refresh();
      } catch (err) {
        setStatus({
          ok: false,
          message: err instanceof Error ? err.message : "Could not save FAQ Document URL."
        });
      }
    });
  }

  return (
    <section className="admin-panel" id="section-faq-document">
      <div className="admin-panel-head">
        <h2>FAQ Document URL</h2>
        <button
          type="button"
          className="admin-mini-btn is-primary"
          onClick={handleSave}
          disabled={pending}
        >
          {pending ? "Saving…" : "Save"}
        </button>
      </div>
      <p className="admin-muted">
        Path or URL to your publicly accessible FAQ PDF file (e.g. <code>/faqs.pdf</code> or an <code>https://</code> link). Opens directly in a new tab from the FAQs item on every camp detail page. Leave blank to hide the FAQs link.
      </p>
      <label style={{ display: "flex", flexDirection: "column", gap: "0.35rem", width: "100%" }}>
        FAQ Document URL
        <input
          type="text"
          placeholder="/path-to-your-faqs.pdf"
          value={url}
          onChange={(e) => {
            setUrl(e.target.value);
            setStatus(null);
          }}
          style={{ width: "100%" }}
        />
      </label>
      {status && (
        <p className={status.ok ? "admin-success" : "admin-error"} role="status">
          {status.message}
        </p>
      )}
    </section>
  );
}
