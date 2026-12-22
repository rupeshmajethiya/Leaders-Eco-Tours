import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { resolveMediaUrl } from "@/lib/content/media-url";
import { getDestinationPageCopy } from "@/lib/content";
import { Terrain } from "@/components/terrain";
import "../../../admin.css";

export const dynamic = "force-dynamic";

export default async function PreviewDestinationPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await requireAdmin("editor");
  const [supabase, pageCopy] = await Promise.all([
    createSupabaseServerClient(),
    getDestinationPageCopy()
  ]);
  if (!supabase) notFound();

  const { data: row } = await supabase
    .from("destinations")
    .select("*")
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();
  if (!row) notFound();

  let coverUrl = "";
  let coverAlt = row.name as string;
  if (row.cover_media_id) {
    const { data: m } = await supabase
      .from("media")
      .select("path, alt")
      .eq("id", row.cover_media_id)
      .maybeSingle();
    if (m) {
      coverUrl = await resolveMediaUrl(m.path as string);
      coverAlt = (m.alt as string) || coverAlt;
    }
  }

  const { data: itinerary } = await supabase
    .from("itineraries")
    .select("id, title, status")
    .eq("destination_id", id)
    .is("deleted_at", null)
    .maybeSingle();

  let days: Array<{ day_number: number; title: string; summary: string; activities: string[] }> = [];
  if (itinerary?.id) {
    const { data: dayRows } = await supabase
      .from("itinerary_days")
      .select("day_number, title, summary, activities")
      .eq("itinerary_id", itinerary.id)
      .order("day_number", { ascending: true });
    days = (dayRows ?? []).map((d) => ({
      day_number: d.day_number as number,
      title: d.title as string,
      summary: (d.summary as string) ?? "",
      activities: Array.isArray(d.activities) ? d.activities : []
    }));
  }

  const highlights = Array.isArray(row.highlights) ? (row.highlights as string[]) : [];

  return (
    <main id="main">
      <div className="admin-preview-banner">
        <strong>Preview mode</strong> — Status: {String(row.status)}
        {" · "}
        <Link href={`/admin/destinations/${id}`}>Back to editor</Link>
      </div>

      <section className="dest-hero">
        <div className="dest-hero-media">
          {coverUrl ? (
            <Image src={coverUrl} alt={coverAlt} fill sizes="100vw" className="dest-hero-photo" />
          ) : (
            <Terrain variant={0} label={coverAlt} />
          )}
          <div className="dest-hero-scrim" aria-hidden="true" />
        </div>
        <div className="container dest-hero-inner">
          <p className="dest-hero-meta">
            <span>
              {String(row.region)} · {String(row.state)}
            </span>
          </p>
          <h1 className="dest-hero-title">{String(row.name)}</h1>
        </div>
      </section>

      <section className="section-space dest-overview-section">
        <div className="container dest-overview-grid">
          <div className="dest-overview-main">
            <h2 className="display-h2">{pageCopy.overviewHeading}</h2>
            <p className="dest-overview-text">
              {(row.summary as string) || pageCopy.fallbackOverview}
            </p>
            {highlights.length > 0 && (
              <div className="dest-highlights">
                <h3>{pageCopy.highlightsHeading}</h3>
                <ul>
                  {highlights.map((h) => (
                    <li key={h}>{h}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          <aside className="dest-facts-card">
            <dl className="dest-facts-list">
              <div><dt>{pageCopy.metaState}</dt><dd>{String(row.state)}</dd></div>
              <div><dt>{pageCopy.metaRegion}</dt><dd>{String(row.region)}</dd></div>
              {row.duration && <div><dt>{pageCopy.metaDuration}</dt><dd>{String(row.duration)}</dd></div>}
              {row.best_season && <div><dt>{pageCopy.metaSeason}</dt><dd>{String(row.best_season)}</dd></div>}
            </dl>
          </aside>
        </div>
      </section>

      <section className="section-space dest-itinerary-section">
        <div className="container">
          <h2 className="display-h2">{pageCopy.itineraryHeading}</h2>
          {days.length > 0 ? (
            <ol className="itinerary-timeline">
              {days.map((day) => (
                <li key={day.day_number} className="itinerary-day">
                  <div className="itinerary-marker" aria-hidden="true">
                    <span>{pageCopy.itineraryDayLabel} {day.day_number}</span>
                  </div>
                  <div className="itinerary-card">
                    <h3>{day.title}</h3>
                    {day.summary && <p>{day.summary}</p>}
                    {day.activities.length > 0 && (
                      <ul>
                        {day.activities.map((a) => <li key={a}>{a}</li>)}
                      </ul>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <div className="itinerary-empty">
              <div className="itinerary-empty-copy">
                <h3>{pageCopy.itineraryEmptyHeading}</h3>
                <p>{pageCopy.itineraryEmptyText}</p>
              </div>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
