import Link from "next/link";
import type { AdminRole } from "@/lib/auth/admin-guard";
import { getAdminCopy } from "@/lib/content";

export async function AdminShell({
  session,
  active,
  title,
  children
}: {
  session: { email: string; role: AdminRole };
  active: string;
  title: string;
  children: React.ReactNode;
}) {
  const copy = await getAdminCopy();
  return (
    <main id="main" className="admin-shell">
      <header className="admin-topbar">
        <div className="admin-topbar-inner">
          <div>
            <p className="admin-brand-label">{copy.brandTitle}</p>
            <h1 className="admin-heading">{title}</h1>
          </div>
          <div className="admin-account">
            <span className="admin-user-email">{session.email}</span>
            <span className="admin-role-badge">{copy.roleLabel[session.role]}</span>
            <Link href="/" className="admin-view-site-btn">
              {copy.login.backHome}
            </Link>
            <form method="post" action="/auth/logout">
              <button type="submit" className="admin-signout-btn">
                {copy.signOut}
              </button>
            </form>
          </div>
        </div>
        <nav className="admin-subnav" aria-label={copy.brandTitle}>
          <div className="admin-subnav-inner">
            <Link href="/admin" className={active === "home" ? "is-active" : undefined}>
              Overview
            </Link>
            <Link href="/admin/dashboard" className={active === "dashboard" ? "is-active" : undefined}>
              Dashboard
            </Link>
            <Link href="/admin/camps" className={active === "camps" ? "is-active" : undefined}>
              Camps
            </Link>
            <Link href="/admin/camp-categories" className={active === "camp-categories" ? "is-active" : undefined}>
              Categories
            </Link>
            <Link href="/admin/camps/settings" className={active === "camp-settings" ? "is-active" : undefined}>
              Camp labels
            </Link>
            <Link href="/admin/destinations" className={active === "destinations" ? "is-active" : undefined}>
              Destinations
            </Link>
            <Link href="/admin/pages" className={active === "pages" ? "is-active" : undefined}>
              Pages
            </Link>
            <Link href="/admin/media" className={active === "media" ? "is-active" : undefined}>
              Media
            </Link>
            <Link href="/admin/enquiries" className={active === "enquiries" ? "is-active" : undefined}>
              Enquiries
            </Link>
            {session.role === "owner" && (
              <>
                <Link href="/admin/departures" className={active === "departures" ? "is-active" : undefined}>
                  Departures
                </Link>
                <Link href="/admin/bookings" className={active === "bookings" ? "is-active" : undefined}>
                  Bookings
                </Link>
                <Link href="/admin/settings" className={active === "settings" ? "is-active" : undefined}>
                  Settings
                </Link>
              </>
            )}
          </div>
        </nav>
      </header>
      <div className="admin-body">{children}</div>
    </main>
  );
}
