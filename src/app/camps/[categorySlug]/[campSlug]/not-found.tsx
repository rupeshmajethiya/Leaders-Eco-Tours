import Link from "next/link";

export default function CampNotFound() {
  return (
    <main id="main" className="camp-notfound-shell">
      <div className="container camp-empty-state">
        <h1>Camp not found</h1>
        <p>This camp may be a draft, moved to another category, or no longer available.</p>
        <div className="camp-empty-actions">
          <Link href="/camps" className="button">
            Browse all camps
          </Link>
          <Link href="/" className="camp-secondary-link">
            Back to home
          </Link>
        </div>
      </div>
    </main>
  );
}
