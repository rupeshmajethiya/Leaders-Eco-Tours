import Link from "next/link";

export default function CategoryNotFound() {
  return (
    <main id="main" className="camp-notfound-shell">
      <div className="container camp-empty-state">
        <h1>Category not found</h1>
        <p>This camp category may have been moved or hidden.</p>
        <div className="camp-empty-actions">
          <Link href="/camps" className="button">
            Browse camp categories
          </Link>
          <Link href="/" className="camp-secondary-link">
            Back to home
          </Link>
        </div>
      </div>
    </main>
  );
}
