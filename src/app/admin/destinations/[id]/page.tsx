import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AdminShell } from "@/components/admin-shell";
import {
  DestinationEditor,
  type DayModel,
  type DestEditModel,
  type MediaOption
} from "@/components/admin/destination-editor";
import "../../admin.css";

export const dynamic = "force-dynamic";

export default async function AdminDestinationEditPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await requireAdmin("editor");
  const supabase = await createSupabaseServerClient();
  if (!supabase) notFound();

  const { data: mediaRows } = await supabase
    .from("media")
    .select("id, alt, path, consent_confirmed")
    .is("deleted_at", null)
    .order("created_at", { ascending: false });

  const media = (mediaRows ?? []) as MediaOption[];

  if (id === "new") {
    const empty: DestEditModel = {
      name: "",
      slug: "",
      state: "",
      region: "",
      summary: "",
      duration: "",
      best_season: "",
      highlights: [],
      inclusions: [],
      exclusions: [],
      seo_title: "",
      seo_description: "",
      cover_media_id: null,
      sort_order: 0,
      status: "draft"
    };
    return (
      <AdminShell session={session} active="destinations" title="New destination">
        <DestinationEditor
          destination={empty}
          itineraryTitle=""
          itineraryStatus="draft"
          days={[]}
          media={media}
        />
      </AdminShell>
    );
  }

  const { data: row } = await supabase
    .from("destinations")
    .select("*")
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();

  if (!row) notFound();

  const { data: itinerary } = await supabase
    .from("itineraries")
    .select("id, title, status")
    .eq("destination_id", id)
    .is("deleted_at", null)
    .maybeSingle();

  let days: DayModel[] = [];
  if (itinerary?.id) {
    const { data: dayRows } = await supabase
      .from("itinerary_days")
      .select("day_number, title, summary, activities, photo_media_id")
      .eq("itinerary_id", itinerary.id)
      .order("day_number", { ascending: true });

    days = (dayRows ?? []).map((d) => ({
      day_number: d.day_number as number,
      title: d.title as string,
      summary: (d.summary as string) ?? "",
      activitiesText: Array.isArray(d.activities) ? d.activities.join("\n") : "",
      photo_media_id: (d.photo_media_id as string | null) ?? null
    }));
  }

  const dest: DestEditModel = {
    id: row.id as string,
    name: row.name as string,
    slug: row.slug as string,
    state: row.state as string,
    region: row.region as string,
    summary: (row.summary as string) ?? "",
    duration: (row.duration as string) ?? "",
    best_season: (row.best_season as string) ?? "",
    highlights: Array.isArray(row.highlights) ? row.highlights : [],
    inclusions: Array.isArray(row.inclusions) ? row.inclusions : [],
    exclusions: Array.isArray(row.exclusions) ? row.exclusions : [],
    seo_title: (row.seo_title as string) ?? "",
    seo_description: (row.seo_description as string) ?? "",
    cover_media_id: (row.cover_media_id as string | null) ?? null,
    sort_order: (row.sort_order as number) ?? 0,
    status: (row.status as "draft" | "published" | "archived") ?? "draft"
  };

  return (
    <AdminShell session={session} active="destinations" title={dest.name}>
      <DestinationEditor
        destination={dest}
        itineraryTitle={(itinerary?.title as string) ?? `${dest.name} itinerary`}
        itineraryStatus={(itinerary?.status as "draft" | "published" | "archived") ?? "draft"}
        days={days}
        media={media}
      />
    </AdminShell>
  );
}
