import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth/require-admin";
import { getAdminCopy } from "@/lib/content";
import { AdminShell } from "@/components/admin-shell";
import "./admin.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false }
};

export default async function AdminPage() {
  const [session, copy] = await Promise.all([requireAdmin("editor"), getAdminCopy()]);

  return (
    <AdminShell session={session} active="home" title={copy.shell.heading}>
      <p className="admin-intro">{copy.shell.intro}</p>

      <nav className="admin-grid" aria-label={copy.brandTitle}>
        {copy.nav.map((item) => {
          const locked = item.ownerOnly && session.role !== "owner";
          const isLive = Boolean(item.href) && !locked;
          const cardContent = (
            <>
              <div className="admin-card-head">
                <h3>{item.label}</h3>
                <span className={isLive ? "admin-status-pill is-published" : "admin-stage-tag"}>
                  {item.stage}
                </span>
              </div>
              <p>{item.note}</p>
              {item.ownerOnly && (
                <span className="admin-owner-tag">{copy.shell.ownerOnly}</span>
              )}
            </>
          );

          return isLive ? (
            <Link key={item.id} href={item.href} className="admin-card is-link">
              {cardContent}
            </Link>
          ) : (
            <div key={item.id} className="admin-card is-locked" aria-disabled="true">
              {cardContent}
            </div>
          );
        })}
      </nav>
    </AdminShell>
  );
}
