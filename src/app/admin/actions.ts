"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/auth/require-admin";
import { logAudit, revalidatePublicContent } from "@/lib/admin/audit";
import {
  destinationInputSchema,
  footerBackgroundSettingsSchema,
  heroBackgroundImageSchema,
  itinerarySaveSchema,
  linesToArray,
  mediaMetaSchema,
  programmeInputSchema,
  settingsBrandSchema,
  settingsNavigationSchema,
  settingsSafetySchema,
  settingsSocialsSchema,
  siteSettingsSchema,
  whyChooseSchema
} from "@/lib/admin/schemas";
import {
  mergeNavigationItems,
  serializeNavigationStorage
} from "@/lib/content/navigation";
import { introSettingsSchema } from "@/lib/content/intro";
import { homepageContentSettingsSchema } from "@/lib/content/homepage-content";

export type ActionState = { ok: boolean; message: string };

async function getAuthedDb(role: "editor" | "owner" = "editor") {
  const session = await requireAdmin(role);
  const supabase = await createSupabaseServerClient();
  if (!supabase) throw new Error("Supabase not configured.");
  return { session, supabase };
}

function revalidateMediaPickerRoutes() {
  revalidatePath("/admin/destinations/[id]", "page");
  revalidatePath("/admin/programmes", "page");
  revalidatePath("/admin/pages/[id]", "page");
}

/* ---------------- DESTINATIONS ---------------- */
export async function saveDestinationAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const { session, supabase } = await getAuthedDb("editor");
  const raw = {
    id: String(formData.get("id") ?? "").trim() || undefined,
    name: String(formData.get("name") ?? ""),
    slug: String(formData.get("slug") ?? ""),
    state: String(formData.get("state") ?? ""),
    region: String(formData.get("region") ?? ""),
    summary: String(formData.get("summary") ?? ""),
    duration: String(formData.get("duration") ?? ""),
    best_season: String(formData.get("best_season") ?? ""),
    highlights: linesToArray(String(formData.get("highlights") ?? "")),
    inclusions: linesToArray(String(formData.get("inclusions") ?? "")),
    exclusions: linesToArray(String(formData.get("exclusions") ?? "")),
    seo_title: String(formData.get("seo_title") ?? ""),
    seo_description: String(formData.get("seo_description") ?? ""),
    cover_media_id: String(formData.get("cover_media_id") ?? "").trim() || null,
    sort_order: Number(formData.get("sort_order") ?? 0),
    status: String(formData.get("status") ?? "draft")
  };

  const parsed = destinationInputSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Check the form fields." };
  }

  const d = parsed.data;
  const recordId = d.id ?? d.slug;

  const { error } = await supabase.from("destinations").upsert(
    {
      id: recordId,
      name: d.name,
      slug: d.slug,
      state: d.state,
      region: d.region,
      summary: d.summary,
      duration: d.duration,
      best_season: d.best_season,
      highlights: d.highlights,
      inclusions: d.inclusions,
      exclusions: d.exclusions,
      seo_title: d.seo_title,
      seo_description: d.seo_description,
      cover_media_id: d.cover_media_id,
      sort_order: d.sort_order,
      status: d.status,
      draft: d.status !== "published",
      deleted_at: null,
      updated_at: new Date().toISOString()
    },
    { onConflict: "id" }
  );

  if (error) return { ok: false, message: error.message };

  await logAudit({
    actorEmail: session.email,
    action: d.id ? "destination.update" : "destination.create",
    entityType: "destination",
    entityId: recordId,
    metadata: { status: d.status, slug: d.slug }
  });
  revalidatePublicContent(d.slug);

  if (!d.id) {
    redirect(`/admin/destinations/${recordId}`);
  }
  return { ok: true, message: `Saved ${d.name} (${d.status}).` };
}

export async function softDeleteDestinationAction(id: string): Promise<ActionState> {
  const { session, supabase } = await getAuthedDb("editor");
  const { data: row } = await supabase
    .from("destinations")
    .select("slug")
    .eq("id", id)
    .maybeSingle();

  const { error } = await supabase
    .from("destinations")
    .update({ deleted_at: new Date().toISOString(), status: "archived", updated_at: new Date().toISOString() })
    .eq("id", id);

  if (error) return { ok: false, message: error.message };
  await logAudit({
    actorEmail: session.email,
    action: "destination.delete",
    entityType: "destination",
    entityId: id
  });
  revalidatePublicContent(row?.slug);
  return { ok: true, message: "Destination moved to archive." };
}

export async function reorderDestinationAction(
  id: string,
  direction: "up" | "down"
): Promise<ActionState> {
  const { session, supabase } = await getAuthedDb("editor");
  const { data: rows } = await supabase
    .from("destinations")
    .select("id, sort_order, slug")
    .is("deleted_at", null)
    .order("sort_order", { ascending: true });

  if (!rows || rows.length < 2) return { ok: false, message: "Nothing to reorder." };
  const idx = rows.findIndex((r) => r.id === id);
  const swapIdx = direction === "up" ? idx - 1 : idx + 1;
  if (idx < 0 || swapIdx < 0 || swapIdx >= rows.length) return { ok: true, message: "Already at boundary." };

  const a = rows[idx];
  const b = rows[swapIdx];
  await supabase.from("destinations").update({ sort_order: b.sort_order }).eq("id", a.id);
  await supabase.from("destinations").update({ sort_order: a.sort_order }).eq("id", b.id);

  await logAudit({
    actorEmail: session.email,
    action: "destination.reorder",
    entityType: "destination",
    entityId: id,
    metadata: { direction }
  });
  revalidatePublicContent(a.slug);
  return { ok: true, message: "Order updated." };
}

/* ---------------- ITINERARIES ---------------- */
export async function saveItineraryAction(payload: unknown): Promise<ActionState> {
  const { session, supabase } = await getAuthedDb("editor");
  const parsed = itinerarySaveSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid itinerary data." };
  }
  const { destination_id, title, status, days } = parsed.data;

  const { data: existing } = await supabase
    .from("itineraries")
    .select("id")
    .eq("destination_id", destination_id)
    .is("deleted_at", null)
    .maybeSingle();

  let itineraryId = existing?.id as string | undefined;
  if (itineraryId) {
    const { error } = await supabase
      .from("itineraries")
      .update({ title, status, updated_at: new Date().toISOString() })
      .eq("id", itineraryId);
    if (error) return { ok: false, message: error.message };
  } else {
    const { data: created, error } = await supabase
      .from("itineraries")
      .insert({ destination_id, title, status })
      .select("id")
      .single();
    if (error || !created) return { ok: false, message: error?.message ?? "Failed to create itinerary." };
    itineraryId = created.id;
  }

  // Replace days atomically for this itinerary
  const { error: delErr } = await supabase
    .from("itinerary_days")
    .delete()
    .eq("itinerary_id", itineraryId);
  if (delErr) return { ok: false, message: delErr.message };

  if (days.length > 0) {
    const normalized = days.map((day, idx) => ({
      itinerary_id: itineraryId,
      day_number: idx + 1,
      title: day.title,
      summary: day.summary,
      activities: day.activities,
      photo_media_id: day.photo_media_id ?? null
    }));
    const { error: insErr } = await supabase.from("itinerary_days").insert(normalized);
    if (insErr) return { ok: false, message: insErr.message };
  }

  const { data: dest } = await supabase
    .from("destinations")
    .select("slug")
    .eq("id", destination_id)
    .maybeSingle();

  await logAudit({
    actorEmail: session.email,
    action: "itinerary.save",
    entityType: "itinerary",
    entityId: itineraryId,
    metadata: { destination_id, days: days.length, status }
  });
  revalidatePublicContent(dest?.slug);
  return { ok: true, message: `Itinerary saved (${days.length} days, ${status}).` };
}

/* ---------------- PROGRAMMES ---------------- */
export async function saveProgrammeAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const { session, supabase } = await getAuthedDb("editor");
  const parsed = programmeInputSchema.safeParse({
    id: String(formData.get("id") ?? "").trim() || undefined,
    name: String(formData.get("name") ?? ""),
    slug: String(formData.get("slug") ?? ""),
    description: String(formData.get("description") ?? ""),
    cover_media_id: String(formData.get("cover_media_id") ?? "").trim() || null,
    sort_order: Number(formData.get("sort_order") ?? 0),
    status: String(formData.get("status") ?? "draft")
  });
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Check programme fields." };
  }
  const p = parsed.data;
  const id = p.id ?? p.slug;
  const writeDb = createSupabaseAdminClient() ?? supabase;
  const { error } = await writeDb.from("programmes").upsert(
    {
      id,
      slug: p.slug,
      name: p.name,
      description: p.description,
      cover_media_id: p.cover_media_id,
      sort_order: p.sort_order,
      status: p.status,
      draft: p.status !== "published",
      deleted_at: null,
      updated_at: new Date().toISOString()
    },
    { onConflict: "id" }
  );
  if (error) return { ok: false, message: error.message };

  await logAudit({
    actorEmail: session.email,
    action: p.id ? "programme.update" : "programme.create",
    entityType: "programme",
    entityId: id,
    metadata: { status: p.status }
  });
  revalidatePublicContent();
  return { ok: true, message: `Saved ${p.name} (${p.status}).` };
}

export async function softDeleteProgrammeAction(id: string): Promise<ActionState> {
  const { session, supabase } = await getAuthedDb("editor");
  const { error } = await supabase
    .from("programmes")
    .update({ deleted_at: new Date().toISOString(), status: "archived", updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) return { ok: false, message: error.message };
  await logAudit({ actorEmail: session.email, action: "programme.delete", entityType: "programme", entityId: id });
  revalidatePublicContent();
  return { ok: true, message: "Programme archived." };
}

/* ---------------- MEDIA ---------------- */
export async function registerUploadedMediaAction(input: {
  id: string;
  path: string;
  alt: string;
  credit: string;
  author: string;
  license: string;
  width: number;
  height: number;
  illustrative: boolean;
  consent_confirmed: boolean;
}): Promise<ActionState> {
  const { session, supabase } = await getAuthedDb("editor");
  const parsed = mediaMetaSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid media metadata." };
  }
  const { error } = await supabase.from("media").insert({
    id: parsed.data.id,
    path: input.path,
    alt: parsed.data.alt,
    credit: parsed.data.credit,
    author: parsed.data.author,
    license: parsed.data.license,
    illustrative: parsed.data.illustrative,
    width: input.width || null,
    height: input.height || null,
    consent_confirmed: parsed.data.consent_confirmed
  });
  if (error) return { ok: false, message: error.message };

  await logAudit({
    actorEmail: session.email,
    action: "media.upload",
    entityType: "media",
    entityId: parsed.data.id,
    metadata: { consent_confirmed: parsed.data.consent_confirmed }
  });
  revalidatePublicContent();
  revalidateMediaPickerRoutes();
  return { ok: true, message: "Photo uploaded to library." };
}

export async function updateMediaMetaAction(input: unknown): Promise<ActionState> {
  const { session, supabase } = await getAuthedDb("editor");
  const parsed = mediaMetaSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid metadata." };
  }
  const { id, ...fields } = parsed.data;
  const { error } = await supabase
    .from("media")
    .update({ ...fields, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) return { ok: false, message: error.message };

  await logAudit({
    actorEmail: session.email,
    action: "media.update",
    entityType: "media",
    entityId: id,
    metadata: { consent_confirmed: fields.consent_confirmed }
  });
  revalidatePublicContent();
  revalidateMediaPickerRoutes();
  return { ok: true, message: "Photo details updated." };
}

export async function deleteUnusedMediaAction(id: string): Promise<ActionState> {
  const { session, supabase } = await getAuthedDb("editor");

  const [{ count: destCount }, { count: progCount }, { count: dayCount }] = await Promise.all([
    supabase.from("destinations").select("id", { count: "exact", head: true }).eq("cover_media_id", id).is("deleted_at", null),
    supabase.from("programmes").select("id", { count: "exact", head: true }).eq("cover_media_id", id).is("deleted_at", null),
    supabase.from("itinerary_days").select("id", { count: "exact", head: true }).eq("photo_media_id", id)
  ]);

  if ((destCount ?? 0) + (progCount ?? 0) + (dayCount ?? 0) > 0) {
    return { ok: false, message: "This photo is still in use by a destination, programme, or itinerary day." };
  }

  const { data: row } = await supabase.from("media").select("path").eq("id", id).maybeSingle();
  const { error } = await supabase
    .from("media")
    .update({ deleted_at: new Date().toISOString(), updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) return { ok: false, message: error.message };

  // Remove uploaded object from private bucket if it lives in Supabase Storage
  if (row?.path && !row.path.startsWith("/")) {
    const admin = createSupabaseAdminClient();
    await admin?.storage.from("camp-media").remove([row.path]);
  }

  await logAudit({ actorEmail: session.email, action: "media.delete", entityType: "media", entityId: id });
  revalidatePublicContent();
  revalidateMediaPickerRoutes();
  return { ok: true, message: "Photo removed." };
}

/* ---------------- SETTINGS (OWNER ONLY) ---------------- */
export async function saveSettingsAction(payload: unknown): Promise<ActionState> {
  const { session, supabase } = await getAuthedDb("owner");
  const parsed = siteSettingsSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Check settings fields." };
  }
  const s = parsed.data;
  const safety_points = s.safety_points.map((pt, order) => ({
    id: pt.id,
    slug: pt.id,
    text: pt.text,
    placement: pt.placement,
    order,
    published: true
  }));

  const writeDb = createSupabaseAdminClient() ?? supabase;
  const upsertPayload: Record<string, unknown> = {
    id: 1,
    name: s.name,
    tagline: s.tagline,
    hero_line: s.hero_line,
    phone: s.phone,
    phone_href: s.phone_href,
    whatsapp: s.whatsapp,
    email: s.email,
    address: s.address,
    social_links: {
      instagram: s.social_instagram,
      facebook: s.social_facebook,
      youtube: s.social_youtube
    },
    safety_points,
    updated_at: new Date().toISOString()
  };

  if (s.navigation_items || s.navigation_labels) {
    const { data: current } = await supabase
      .from("site_settings")
      .select("camp_settings")
      .eq("id", 1)
      .maybeSingle();
    const existingCampSettings =
      current?.camp_settings && typeof current.camp_settings === "object"
        ? (current.camp_settings as Record<string, unknown>)
        : {};
    const items = s.navigation_items ?? mergeNavigationItems(s.navigation_labels);
    const serialized = serializeNavigationStorage(items);
    upsertPayload.navigation_labels = serialized;
    const programsItem = items.find((item) => item.id === "programs");
    if (programsItem) {
      upsertPayload.camp_settings = {
        ...existingCampSettings,
        navLabel: programsItem.label
      };
    }
  }

  const { error } = await writeDb.from("site_settings").upsert(upsertPayload, { onConflict: "id" });
  if (error) return { ok: false, message: `Save failed: ${error.message}` };

  await logAudit({ actorEmail: session.email, action: "settings.update", entityType: "site_settings", entityId: "1" });
  revalidatePublicContent();
  return { ok: true, message: "All settings saved and live on the website." };
}

export async function saveSettingsSectionAction(
  section: "brand" | "socials" | "safety" | "navigation",
  payload: unknown
): Promise<ActionState> {
  const { session, supabase } = await getAuthedDb("owner");
  const writeDb = createSupabaseAdminClient() ?? supabase;

  // Load current row so saving one section never wipes the other sections
  const { data: current } = await supabase
    .from("site_settings")
    .select("*")
    .eq("id", 1)
    .maybeSingle();

  const base: Record<string, unknown> = {
    id: 1,
    name: (current?.name as string) || "LEADERS ECO TOURS",
    tagline: (current?.tagline as string) || "Explore. Experience. Learn. Lead.",
    hero_line: (current?.hero_line as string) ?? "",
    phone: (current?.phone as string) || "+91 92235 96520",
    phone_href: (current?.phone_href as string) || "tel:+919223596520",
    whatsapp: (current?.whatsapp as string) || "https://wa.me/919223596520",
    email: (current?.email as string) ?? "",
    address: (current?.address as string) ?? "",
    social_links: (current?.social_links as Record<string, string>) ?? {
      instagram: "",
      facebook: "",
      youtube: ""
    },
    safety_points: Array.isArray(current?.safety_points) ? current.safety_points : [],
    updated_at: new Date().toISOString()
  };

  if (section === "brand") {
    const parsed = settingsBrandSchema.safeParse(payload);
    if (!parsed.success) {
      return { ok: false, message: parsed.error.issues[0]?.message ?? "Check brand & contact fields." };
    }
    Object.assign(base, parsed.data);
  } else if (section === "socials") {
    const parsed = settingsSocialsSchema.safeParse(payload);
    if (!parsed.success) {
      return { ok: false, message: parsed.error.issues[0]?.message ?? "Check social link URLs." };
    }
    base.social_links = {
      instagram: parsed.data.social_instagram,
      facebook: parsed.data.social_facebook,
      youtube: parsed.data.social_youtube
    };
  } else if (section === "navigation") {
    const parsed = settingsNavigationSchema.safeParse(payload);
    if (!parsed.success) {
      return { ok: false, message: parsed.error.issues[0]?.message ?? "Check navigation menu names and links." };
    }
    const existingCampSettings =
      current?.camp_settings && typeof current.camp_settings === "object"
        ? (current.camp_settings as Record<string, unknown>)
        : {};
    const items =
      parsed.data.navigation_items ??
      mergeNavigationItems(parsed.data.navigation_labels, existingCampSettings.navLabel as string | undefined);
    base.navigation_labels = serializeNavigationStorage(items);
    const programsItem = items.find((item) => item.id === "programs");
    if (programsItem) {
      base.camp_settings = {
        ...existingCampSettings,
        navLabel: programsItem.label
      };
    }
  } else {
    const parsed = settingsSafetySchema.safeParse(payload);
    if (!parsed.success) {
      return { ok: false, message: parsed.error.issues[0]?.message ?? "Check safety points." };
    }
    base.safety_points = parsed.data.safety_points.map((pt, order) => ({
      id: pt.id,
      slug: pt.id,
      text: pt.text,
      placement: pt.placement,
      order,
      published: true
    }));
  }

  const { error } = await writeDb.from("site_settings").upsert(base, { onConflict: "id" });
  if (error) return { ok: false, message: `Save failed: ${error.message}` };

  await logAudit({
    actorEmail: session.email,
    action: `settings.update.${section}`,
    entityType: "site_settings",
    entityId: "1"
  });
  revalidatePublicContent();

  const label =
    section === "brand"
      ? "Brand & contact details"
      : section === "socials"
      ? "Social links"
      : section === "navigation"
      ? "Website navigation"
      : "Safety points";
  return { ok: true, message: `${label} saved and live on the website.` };
}

/* ---------------- HOMEPAGE HERO BACKGROUND IMAGE (OWNER ONLY) ---------------- */
export async function saveHeroBackgroundImageAction(payload: unknown): Promise<ActionState> {
  const { session, supabase } = await getAuthedDb("owner");
  const parsed = heroBackgroundImageSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Check the selected hero background image."
    };
  }

  const writeDb = createSupabaseAdminClient() ?? supabase;
  const { data: current } = await supabase
    .from("site_settings")
    .select("*")
    .eq("id", 1)
    .maybeSingle();

  const existingHero =
    current?.hero_settings && typeof current.hero_settings === "object"
      ? (current.hero_settings as Record<string, unknown>)
      : {};

  const { error } = await writeDb.from("site_settings").upsert(
    {
      id: 1,
      name: (current?.name as string) || "LEADERS ECO TOURS",
      tagline: (current?.tagline as string) || "Explore. Experience. Learn. Lead.",
      hero_line: (current?.hero_line as string) ?? "",
      phone: (current?.phone as string) || "+91 92235 96520",
      phone_href: (current?.phone_href as string) || "tel:+919223596520",
      whatsapp: (current?.whatsapp as string) || "https://wa.me/919223596520",
      email: (current?.email as string) ?? "",
      address: (current?.address as string) ?? "",
      social_links: (current?.social_links as Record<string, string>) ?? {
        instagram: "",
        facebook: "",
        youtube: ""
      },
      safety_points: Array.isArray(current?.safety_points) ? current.safety_points : [],
      hero_settings: { ...existingHero, mediaId: parsed.data.mediaId },
      updated_at: new Date().toISOString()
    },
    { onConflict: "id" }
  );

  if (error) return { ok: false, message: `Save failed: ${error.message}` };

  await logAudit({
    actorEmail: session.email,
    action: "settings.update.hero_image",
    entityType: "site_settings",
    entityId: "1",
    metadata: { mediaId: parsed.data.mediaId }
  });
  revalidatePublicContent();
  return {
    ok: true,
    message: parsed.data.mediaId
      ? "Homepage Hero Background Image saved and live on the website."
      : "Homepage Hero Background Image restored to default."
  };
}

/* ---------------- FOOTER BACKGROUND SETTINGS (OWNER ONLY) ---------------- */
export async function saveFooterBackgroundSettingsAction(payload: unknown): Promise<ActionState> {
  const { session, supabase } = await getAuthedDb("owner");
  const parsed = footerBackgroundSettingsSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Check the footer background settings."
    };
  }

  const writeDb = createSupabaseAdminClient() ?? supabase;
  const { data: current } = await supabase
    .from("site_settings")
    .select("*")
    .eq("id", 1)
    .maybeSingle();

  const existingFooter =
    current?.footer_settings && typeof current.footer_settings === "object"
      ? (current.footer_settings as Record<string, unknown>)
      : {};

  const { error } = await writeDb.from("site_settings").upsert(
    {
      id: 1,
      name: (current?.name as string) || "LEADERS ECO TOURS",
      tagline: (current?.tagline as string) || "Explore. Experience. Learn. Lead.",
      hero_line: (current?.hero_line as string) ?? "",
      phone: (current?.phone as string) || "+91 92235 96520",
      phone_href: (current?.phone_href as string) || "tel:+919223596520",
      whatsapp: (current?.whatsapp as string) || "https://wa.me/919223596520",
      email: (current?.email as string) ?? "",
      address: (current?.address as string) ?? "",
      social_links: (current?.social_links as Record<string, string>) ?? {
        instagram: "",
        facebook: "",
        youtube: ""
      },
      safety_points: Array.isArray(current?.safety_points) ? current.safety_points : [],
      footer_settings: { ...existingFooter, ...parsed.data },
      updated_at: new Date().toISOString()
    },
    { onConflict: "id" }
  );

  if (error) return { ok: false, message: `Save failed: ${error.message}` };

  await logAudit({
    actorEmail: session.email,
    action: "settings.update.footer_background",
    entityType: "site_settings",
    entityId: "1",
    metadata: parsed.data
  });
  revalidatePublicContent();
  return {
    ok: true,
    message: parsed.data.mediaId
      ? "Footer Background Image saved and live on the website."
      : "Footer Background Image removed. The dark-green fallback is live."
  };
}

/* ---------------- WHY CHOOSE US SECTION (OWNER ONLY) ---------------- */
export async function saveWhyChooseAction(payload: unknown): Promise<ActionState> {
  const { session, supabase } = await getAuthedDb("owner");
  const parsed = whyChooseSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Check the Why Choose Us fields."
    };
  }

  const writeDb = createSupabaseAdminClient() ?? supabase;
  const { data: current } = await supabase
    .from("site_settings")
    .select("*")
    .eq("id", 1)
    .maybeSingle();

  const { error } = await writeDb.from("site_settings").upsert(
    {
      id: 1,
      name: (current?.name as string) || "LEADERS ECO TOURS",
      tagline: (current?.tagline as string) || "Explore. Experience. Learn. Lead.",
      hero_line: (current?.hero_line as string) ?? "",
      phone: (current?.phone as string) || "+91 92235 96520",
      phone_href: (current?.phone_href as string) || "tel:+919223596520",
      whatsapp: (current?.whatsapp as string) || "https://wa.me/919223596520",
      email: (current?.email as string) ?? "",
      address: (current?.address as string) ?? "",
      social_links: (current?.social_links as Record<string, string>) ?? {
        instagram: "",
        facebook: "",
        youtube: ""
      },
      safety_points: Array.isArray(current?.safety_points) ? current.safety_points : [],
      why_choose_settings: parsed.data,
      updated_at: new Date().toISOString()
    },
    { onConflict: "id" }
  );

  if (error) return { ok: false, message: `Save failed: ${error.message}` };

  await logAudit({
    actorEmail: session.email,
    action: "settings.update.why_choose",
    entityType: "site_settings",
    entityId: "1"
  });
  revalidatePublicContent();
  return {
    ok: true,
    message: "Why Choose Us Section saved and live on the website."
  };
}

export async function saveIntroSettingsAction(payload: unknown): Promise<ActionState> {
  const { session, supabase } = await getAuthedDb("owner");
  const parsed = introSettingsSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Check the Homepage Welcome Section fields."
    };
  }

  const writeDb = createSupabaseAdminClient() ?? supabase;
  const { data: current } = await supabase
    .from("site_settings")
    .select("*")
    .eq("id", 1)
    .maybeSingle();

  const { error } = await writeDb.from("site_settings").upsert(
    {
      id: 1,
      name: (current?.name as string) || "LEADERS ECO TOURS",
      tagline: (current?.tagline as string) || "Explore. Experience. Learn. Lead.",
      hero_line: (current?.hero_line as string) ?? "",
      phone: (current?.phone as string) || "+91 92235 96520",
      phone_href: (current?.phone_href as string) || "tel:+919223596520",
      whatsapp: (current?.whatsapp as string) || "https://wa.me/919223596520",
      email: (current?.email as string) ?? "",
      address: (current?.address as string) ?? "",
      social_links: (current?.social_links as Record<string, string>) ?? {
        instagram: "",
        facebook: "",
        youtube: ""
      },
      safety_points: Array.isArray(current?.safety_points) ? current.safety_points : [],
      intro_settings: parsed.data,
      updated_at: new Date().toISOString()
    },
    { onConflict: "id" }
  );

  if (error) return { ok: false, message: `Save failed: ${error.message}` };

  await logAudit({
    actorEmail: session.email,
    action: "settings.update.intro",
    entityType: "site_settings",
    entityId: "1"
  });
  revalidatePublicContent();
  return {
    ok: true,
    message: "Homepage Welcome Section saved and live on the website."
  };
}

export async function saveHomepageContentAction(payload: unknown): Promise<ActionState> {
  const { session, supabase } = await getAuthedDb("owner");
  const parsed = homepageContentSettingsSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Check the Homepage Content fields."
    };
  }

  const writeDb = createSupabaseAdminClient() ?? supabase;
  const { data: current } = await supabase
    .from("site_settings")
    .select("*")
    .eq("id", 1)
    .maybeSingle();

  const { error } = await writeDb.from("site_settings").upsert(
    {
      id: 1,
      name: (current?.name as string) || "LEADERS ECO TOURS",
      tagline: (current?.tagline as string) || "Explore. Experience. Learn. Lead.",
      hero_line: (current?.hero_line as string) ?? "",
      phone: (current?.phone as string) || "+91 92235 96520",
      phone_href: (current?.phone_href as string) || "tel:+919223596520",
      whatsapp: (current?.whatsapp as string) || "https://wa.me/919223596520",
      email: (current?.email as string) ?? "",
      address: (current?.address as string) ?? "",
      social_links: (current?.social_links as Record<string, string>) ?? {
        instagram: "",
        facebook: "",
        youtube: ""
      },
      safety_points: Array.isArray(current?.safety_points) ? current.safety_points : [],
      homepage_content_settings: parsed.data,
      updated_at: new Date().toISOString()
    },
    { onConflict: "id" }
  );

  if (error) return { ok: false, message: `Save failed: ${error.message}` };

  await logAudit({
    actorEmail: session.email,
    action: "settings.update.homepage_content",
    entityType: "site_settings",
    entityId: "1"
  });
  revalidatePublicContent();
  return {
    ok: true,
    message: "Homepage Content saved and live on the website."
  };
}

export async function saveFaqDocumentUrlAction(rawUrl: unknown): Promise<ActionState> {
  const { session, supabase } = await getAuthedDb("owner");
  const { faqDocumentUrlSchema } = await import("@/lib/camps/schemas");
  const parsed = faqDocumentUrlSchema.safeParse(rawUrl);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Enter a valid FAQ Document URL."
    };
  }

  const writeDb = createSupabaseAdminClient() ?? supabase;
  const { data: current } = await supabase
    .from("site_settings")
    .select("camp_settings")
    .eq("id", 1)
    .maybeSingle();

  const existingCampSettings =
    current?.camp_settings && typeof current.camp_settings === "object"
      ? (current.camp_settings as Record<string, unknown>)
      : {};

  const { error } = await writeDb
    .from("site_settings")
    .update({
      camp_settings: { ...existingCampSettings, faqDocumentUrl: parsed.data },
      updated_at: new Date().toISOString()
    })
    .eq("id", 1);

  if (error) return { ok: false, message: `Save failed: ${error.message}` };

  await logAudit({
    actorEmail: session.email,
    action: "settings.update.faq_document_url",
    entityType: "site_settings",
    entityId: "1"
  });
  revalidatePublicContent();
  return {
    ok: true,
    message: parsed.data
      ? "FAQ Document URL saved and live on all camp pages."
      : "FAQ Document URL cleared."
  };
}

export async function saveHeroCarouselAction(payload: unknown): Promise<ActionState> {
  const { session, supabase } = await getAuthedDb("owner");
  const { heroCarouselSettingsSchema } = await import("@/lib/content/hero-carousel");
  const parsed = heroCarouselSettingsSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Check the carousel photographs."
    };
  }

  const writeDb = createSupabaseAdminClient() ?? supabase;
  const { data: current } = await supabase
    .from("site_settings")
    .select("hero_settings")
    .eq("id", 1)
    .maybeSingle();

  const existingHeroSettings =
    current?.hero_settings && typeof current.hero_settings === "object"
      ? (current.hero_settings as Record<string, unknown>)
      : {};

  const normalizedSlides = parsed.data.slides.map((s, idx) => ({
    ...s,
    sortOrder: idx
  }));
  const firstEnabled = normalizedSlides.find((s) => s.enabled)?.mediaId ?? null;

  const { error } = await writeDb
    .from("site_settings")
    .update({
      hero_settings: {
        ...existingHeroSettings,
        mediaId: firstEnabled ?? (existingHeroSettings.mediaId as string | null) ?? null,
        slides: normalizedSlides
      },
      updated_at: new Date().toISOString()
    })
    .eq("id", 1);

  if (error) return { ok: false, message: `Save failed: ${error.message}` };

  await logAudit({
    actorEmail: session.email,
    action: "settings.update.hero_carousel",
    entityType: "site_settings",
    entityId: "1"
  });
  revalidatePublicContent();
  return {
    ok: true,
    message: "Homepage Photo Carousel saved and live on the website."
  };
}

export async function saveFooterBuilderDraftAction(payload: unknown): Promise<ActionState> {
  return persistFooterBuilderState("draft", payload);
}

export async function publishFooterBuilderAction(payload: unknown): Promise<ActionState> {
  return persistFooterBuilderState("publish", payload);
}

async function persistFooterBuilderState(
  mode: "draft" | "publish",
  payload: unknown
): Promise<ActionState> {
  const { session, supabase } = await getAuthedDb("owner");
  const { footerConfigSchema, mergeFooterBuilderState } = await import("@/lib/content/footer-builder");
  const parsed = footerConfigSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Check the footer columns and items."
    };
  }

  const writeDb = createSupabaseAdminClient() ?? supabase;
  const { data: current } = await supabase
    .from("site_settings")
    .select("footer_settings")
    .eq("id", 1)
    .maybeSingle();

  const existing =
    current?.footer_settings && typeof current.footer_settings === "object"
      ? (current.footer_settings as Record<string, unknown>)
      : {};

  const prevState = mergeFooterBuilderState(existing);
  const nextState =
    mode === "publish"
      ? { draft: parsed.data, published: parsed.data }
      : { draft: parsed.data, published: prevState.published };

  const { error } = await writeDb
    .from("site_settings")
    .update({
      footer_settings: { ...existing, builderState: nextState },
      updated_at: new Date().toISOString()
    })
    .eq("id", 1);

  if (error) return { ok: false, message: `Save failed: ${error.message}` };

  await logAudit({
    actorEmail: session.email,
    action: mode === "publish" ? "settings.publish.footer_builder" : "settings.draft.footer_builder",
    entityType: "site_settings",
    entityId: "1"
  });
  if (mode === "publish") revalidatePublicContent();
  return {
    ok: true,
    message:
      mode === "publish"
        ? "Footer published live across the website."
        : "Footer draft saved. The live footer is unchanged."
  };
}

export async function saveFooterBuilderAction(payload: unknown): Promise<ActionState> {
  return persistFooterBuilderState("draft", payload);
}
