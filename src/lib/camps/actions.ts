"use server";
import { randomUUID } from "node:crypto";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/auth/require-admin";
import { logAudit, revalidateCamps } from "@/lib/admin/audit";
import { applySlugRename } from "@/lib/camps/redirects";
import {
  campInputSchema,
  campSettingsSchema,
  categoryInputSchema,
  rupeesToPaise
} from "@/lib/camps/schemas";

type CampActionResult = {
  ok: boolean;
  message: string;
  id?: string;
  warning?: string;
};

async function getAuthedDb() {
  const session = await requireAdmin("editor");
  const supabase = await createSupabaseServerClient();
  if (!supabase) throw new Error("Supabase not configured.");
  // Use service-role client after server-side allowlist verification so
  // authenticated admins are never blocked by RLS quirks, matching src/app/admin/actions.ts.
  const db = createSupabaseAdminClient() ?? supabase;
  return { session, supabase: db };
}

function isSafePdfPath(path: string): boolean {
  return path.startsWith("itineraries/") && !path.includes("..") && path.endsWith(".pdf");
}

async function removeStoredPdf(path: string) {
  if (!path || !isSafePdfPath(path)) return;
  const admin = createSupabaseAdminClient();
  if (!admin) return;
  await admin.storage.from("camp-pdfs").remove([path]);
}

async function syncSlugRedirect(
  supabase: NonNullable<Awaited<ReturnType<typeof createSupabaseServerClient>>>,
  entityType: "category" | "camp",
  oldSlug: string,
  newSlug: string
) {
  if (!oldSlug || !newSlug || oldSlug === newSlug) return;

  const { data: existingRows } = await supabase
    .from("slug_redirects")
    .select("old_slug, new_slug")
    .eq("entity_type", entityType);

  const currentEdges = (existingRows ?? []).map((r) => ({
    oldSlug: r.old_slug as string,
    newSlug: r.new_slug as string
  }));

  const updatedEdges = applySlugRename(currentEdges, oldSlug, newSlug);

  // Rewrite this entity type's redirect edges cleanly to guarantee zero loops
  const admin = createSupabaseAdminClient() ?? supabase;
  await admin.from("slug_redirects").delete().eq("entity_type", entityType);
  if (updatedEdges.length > 0) {
    await admin.from("slug_redirects").insert(
      updatedEdges.map((e) => ({
        entity_type: entityType,
        old_slug: e.oldSlug,
        new_slug: e.newSlug
      }))
    );
  }
}

async function countOrphanPublishedCamps(
  supabase: NonNullable<Awaited<ReturnType<typeof createSupabaseServerClient>>>
): Promise<number> {
  const [{ data: pubCamps }, { data: visCats }, { data: links }] = await Promise.all([
    supabase
      .from("camps")
      .select("id")
      .eq("status", "published")
      .is("deleted_at", null),
    supabase
      .from("camp_categories")
      .select("id")
      .eq("visible", true)
      .is("deleted_at", null),
    supabase.from("camp_category_links").select("camp_id, category_id")
  ]);

  const visCatIds = new Set((visCats ?? []).map((c) => c.id as string));
  const campsWithVisible = new Set<string>();
  for (const l of links ?? []) {
    if (visCatIds.has(l.category_id as string)) {
      campsWithVisible.add(l.camp_id as string);
    }
  }
  return (pubCamps ?? []).filter((c) => !campsWithVisible.has(c.id as string)).length;
}

/* ---------------- CATEGORIES ---------------- */

export async function saveCategoryAction(payload: unknown): Promise<CampActionResult> {
  const { session, supabase } = await getAuthedDb();
  const raw = payload && typeof payload === "object" ? (payload as Record<string, unknown>) : {};
  const orderedCampIds = Array.isArray(raw.ordered_camp_ids)
    ? (raw.ordered_camp_ids as unknown[]).filter((v): v is string => typeof v === "string" && v.length > 0)
    : undefined;

  const parsed = categoryInputSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Check category fields." };
  }
  const d = parsed.data;
  const now = new Date().toISOString();

  let oldSlug = "";
  let recordId = d.id;

  if (recordId) {
    const { data: existing } = await supabase
      .from("camp_categories")
      .select("slug")
      .eq("id", recordId)
      .maybeSingle();
    oldSlug = (existing?.slug as string) ?? "";

    const { error } = await supabase
      .from("camp_categories")
      .update({
        name: d.name,
        slug: d.slug,
        intro: d.intro,
        card_media_id: d.card_media_id || null,
        banner_media_id: d.banner_media_id || null,
        sort_order: d.sort_order,
        visible: d.visible,
        seo_title: d.seo_title,
        seo_description: d.seo_description,
        deleted_at: null,
        updated_at: now
      })
      .eq("id", recordId);

    if (error) {
      return {
        ok: false,
        message: error.code === "23505" ? "That URL slug is already used by another category." : error.message
      };
    }

    if (oldSlug && oldSlug !== d.slug) {
      await syncSlugRedirect(supabase, "category", oldSlug, d.slug);
    }
  } else {
    const { data: maxRow } = await supabase
      .from("camp_categories")
      .select("sort_order")
      .is("deleted_at", null)
      .order("sort_order", { ascending: false })
      .limit(1)
      .maybeSingle();
    const nextOrder = d.sort_order || ((maxRow?.sort_order as number | undefined) ?? -1) + 1;

    const { data: inserted, error } = await supabase
      .from("camp_categories")
      .insert({
        name: d.name,
        slug: d.slug,
        intro: d.intro,
        card_media_id: d.card_media_id || null,
        banner_media_id: d.banner_media_id || null,
        sort_order: nextOrder,
        visible: d.visible,
        seo_title: d.seo_title,
        seo_description: d.seo_description,
        updated_at: now
      })
      .select("id")
      .single();

    if (error || !inserted) {
      return {
        ok: false,
        message: error?.code === "23505" ? "That URL slug is already used by another category." : error?.message ?? "Could not create category."
      };
    }
    recordId = inserted.id as string;
  }

  // If camp links order was edited in the same single-Save form, sync links WITHOUT deleting camps
  if (orderedCampIds && recordId) {
    const uniqueOrdered = Array.from(new Set(orderedCampIds));
    const { data: existingLinks } = await supabase
      .from("camp_category_links")
      .select("camp_id")
      .eq("category_id", recordId);
    const keepSet = new Set(uniqueOrdered);
    const toRemove = (existingLinks ?? [])
      .map((l) => l.camp_id as string)
      .filter((cid) => !keepSet.has(cid));

    if (toRemove.length > 0) {
      const { error: rmErr } = await supabase
        .from("camp_category_links")
        .delete()
        .eq("category_id", recordId)
        .in("camp_id", toRemove);
      if (rmErr) {
        return { ok: false, id: recordId, message: `Category saved, but could not remove old camp links: ${rmErr.message}` };
      }
    }

    if (uniqueOrdered.length > 0) {
      const { error: upsertErr } = await supabase.from("camp_category_links").upsert(
        uniqueOrdered.map((campId, index) => ({
          camp_id: campId,
          category_id: recordId!,
          sort_order: index
        })),
        { onConflict: "camp_id,category_id" }
      );
      if (upsertErr) {
        return { ok: false, id: recordId, message: `Category saved, but could not save camp links: ${upsertErr.message}` };
      }
    }
  }

  const orphans = await countOrphanPublishedCamps(supabase);
  await logAudit({
    actorEmail: session.email,
    action: d.id ? "camp_category.update" : "camp_category.create",
    entityType: "camp_category",
    entityId: recordId,
    metadata: { slug: d.slug, oldSlug: oldSlug || undefined, visible: d.visible }
  });
  revalidateCamps([`/camps/${d.slug}`, oldSlug ? `/camps/${oldSlug}` : ""]);

  return {
    ok: true,
    id: recordId,
    message: `Saved category "${d.name}".`,
    warning:
      orphans > 0
        ? `${orphans} published camp${orphans === 1 ? " has" : "s have"} no visible category and cannot be opened publicly.`
        : undefined
  };
}

export async function reorderCategoryAction(
  id: string,
  direction: "up" | "down"
): Promise<CampActionResult> {
  const { session, supabase } = await getAuthedDb();
  const { data: cats } = await supabase
    .from("camp_categories")
    .select("id, sort_order")
    .is("deleted_at", null)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  const list = cats ?? [];
  const idx = list.findIndex((c) => c.id === id);
  const targetIdx = direction === "up" ? idx - 1 : idx + 1;
  if (idx === -1 || targetIdx < 0 || targetIdx >= list.length) {
    return { ok: true, message: "Order unchanged." };
  }

  const reordered = [...list];
  const [moved] = reordered.splice(idx, 1);
  reordered.splice(targetIdx, 0, moved);

  await Promise.all(
    reordered.map((row, index) =>
      supabase
        .from("camp_categories")
        .update({ sort_order: index, updated_at: new Date().toISOString() })
        .eq("id", row.id)
    )
  );

  await logAudit({
    actorEmail: session.email,
    action: "camp_category.reorder",
    entityType: "camp_category",
    entityId: id,
    metadata: { direction }
  });
  revalidateCamps();
  return { ok: true, message: "Category order updated." };
}

export async function toggleCategoryVisibilityAction(
  id: string,
  visible: boolean
): Promise<CampActionResult> {
  const { session, supabase } = await getAuthedDb();
  const { error } = await supabase
    .from("camp_categories")
    .update({ visible, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) return { ok: false, message: error.message };

  const orphans = await countOrphanPublishedCamps(supabase);
  await logAudit({
    actorEmail: session.email,
    action: "camp_category.visibility",
    entityType: "camp_category",
    entityId: id,
    metadata: { visible }
  });
  revalidateCamps();
  return {
    ok: true,
    message: visible ? "Category is now visible on the website." : "Category is now hidden from the website.",
    warning:
      orphans > 0
        ? `${orphans} published camp${orphans === 1 ? " has" : "s have"} no visible category and cannot be opened publicly.`
        : undefined
  };
}

export async function deleteCategoryAction(id: string): Promise<CampActionResult> {
  const { session, supabase } = await getAuthedDb();
  const { data: cat } = await supabase
    .from("camp_categories")
    .select("name, slug")
    .eq("id", id)
    .maybeSingle();

  // Remove ONLY category links — never delete the camps themselves!
  await supabase.from("camp_category_links").delete().eq("category_id", id);

  const { error } = await supabase
    .from("camp_categories")
    .update({
      deleted_at: new Date().toISOString(),
      visible: false,
      updated_at: new Date().toISOString()
    })
    .eq("id", id);

  if (error) return { ok: false, message: error.message };

  const orphans = await countOrphanPublishedCamps(supabase);
  await logAudit({
    actorEmail: session.email,
    action: "camp_category.delete",
    entityType: "camp_category",
    entityId: id,
    metadata: { name: cat?.name, slug: cat?.slug }
  });
  revalidateCamps([cat?.slug ? `/camps/${cat.slug}` : ""]);

  return {
    ok: true,
    message: `Deleted category "${cat?.name ?? ""}". Its camps were kept safely.`,
    warning:
      orphans > 0
        ? `${orphans} published camp${orphans === 1 ? " now has" : "s now have"} no visible category and cannot be opened publicly.`
        : undefined
  };
}

/* ---------------- CAMPS ---------------- */

export async function saveCampAction(payload: unknown): Promise<CampActionResult> {
  const { session, supabase } = await getAuthedDb();
  const parsed = campInputSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Check camp fields." };
  }
  const d = parsed.data;

  let pricePaise: number | null = null;
  try {
    pricePaise = rupeesToPaise(d.price_rupees);
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : "Invalid price." };
  }

  const uniqueCatIds = Array.from(new Set(d.category_ids));
  const canonicalId =
    d.canonical_category_id && uniqueCatIds.includes(d.canonical_category_id)
      ? d.canonical_category_id
      : uniqueCatIds[0] ?? null;

  const newPdfPath = d.itinerary_pdf_path.trim();
  const newPdfName = newPdfPath ? d.itinerary_pdf_name.trim() || `${d.slug}-itinerary.pdf` : "";
  const now = new Date().toISOString();

  let oldSlug = "";
  let oldPdfPath = "";
  let recordId = d.id;

  if (recordId) {
    const { data: existing } = await supabase
      .from("camps")
      .select("slug, itinerary_pdf_path")
      .eq("id", recordId)
      .maybeSingle();

    oldSlug = (existing?.slug as string) ?? "";
    oldPdfPath = (existing?.itinerary_pdf_path as string) ?? "";

    const { error } = await supabase
      .from("camps")
      .update({
        name: d.name,
        slug: d.slug,
        location: d.location,
        short_summary: d.short_summary,
        overview: d.overview,
        duration: d.duration,
        dates: d.dates,
        age_group: d.age_group,
        highlights: d.highlights,
        inclusions: d.inclusions,
        exclusions: d.exclusions,
        things_to_carry: d.things_to_carry,
        faqs: d.faqs,
        price_paise: pricePaise,
        price_note: d.price_note,
        hero_media_id: d.hero_media_id || null,
        gallery_media_ids: d.gallery_media_ids,
        gallery_captions: d.gallery_captions,
        gallery_cover_media_id:
          d.gallery_cover_media_id && d.gallery_media_ids.includes(d.gallery_cover_media_id)
            ? d.gallery_cover_media_id
            : d.gallery_media_ids[0] ?? null,
        itinerary_pdf_path: newPdfPath,
        itinerary_pdf_name: newPdfName,
        brochure_drive_url: d.brochure_drive_url,
        canonical_category_id: canonicalId,
        is_placeholder: d.is_placeholder,
        status: d.status,
        seo_title: d.seo_title,
        seo_description: d.seo_description,
        deleted_at: null,
        updated_at: now
      })
      .eq("id", recordId);

    if (error) {
      return {
        ok: false,
        message: error.code === "23505" ? "That URL slug is already used by another camp." : error.message
      };
    }

    // Delete replaced or removed PDF from storage!
    if (oldPdfPath && oldPdfPath !== newPdfPath) {
      await removeStoredPdf(oldPdfPath);
    }

    if (oldSlug && oldSlug !== d.slug) {
      await syncSlugRedirect(supabase, "camp", oldSlug, d.slug);
    }
  } else {
    const { data: inserted, error } = await supabase
      .from("camps")
      .insert({
        name: d.name,
        slug: d.slug,
        location: d.location,
        short_summary: d.short_summary,
        overview: d.overview,
        duration: d.duration,
        dates: d.dates,
        age_group: d.age_group,
        highlights: d.highlights,
        inclusions: d.inclusions,
        exclusions: d.exclusions,
        things_to_carry: d.things_to_carry,
        faqs: d.faqs,
        price_paise: pricePaise,
        price_note: d.price_note,
        hero_media_id: d.hero_media_id || null,
        gallery_media_ids: d.gallery_media_ids,
        gallery_captions: d.gallery_captions,
        gallery_cover_media_id:
          d.gallery_cover_media_id && d.gallery_media_ids.includes(d.gallery_cover_media_id)
            ? d.gallery_cover_media_id
            : d.gallery_media_ids[0] ?? null,
        itinerary_pdf_path: newPdfPath,
        itinerary_pdf_name: newPdfName,
        brochure_drive_url: d.brochure_drive_url,
        canonical_category_id: canonicalId,
        is_placeholder: d.is_placeholder,
        status: d.status,
        seo_title: d.seo_title,
        seo_description: d.seo_description,
        updated_at: now
      })
      .select("id")
      .single();

    if (error || !inserted) {
      return {
        ok: false,
        message: error?.code === "23505" ? "That URL slug is already used by another camp." : error?.message ?? "Could not create camp."
      };
    }
    recordId = inserted.id as string;
  }

  // Sync many-to-many category links while preserving existing sort_order per category!
  const { data: existingLinks, error: linksReadErr } = await supabase
    .from("camp_category_links")
    .select("category_id, sort_order")
    .eq("camp_id", recordId);

  if (linksReadErr) {
    return {
      ok: false,
      id: recordId,
      message: `Camp "${d.name}" was saved, but existing category links could not be read: ${linksReadErr.message}`
    };
  }

  const existingOrder = new Map<string, number>();
  for (const l of existingLinks ?? []) {
    existingOrder.set(l.category_id as string, l.sort_order as number);
  }

  const removeCats = Array.from(existingOrder.keys()).filter((cid) => !uniqueCatIds.includes(cid));
  if (removeCats.length > 0) {
    const { error: rmLinksErr } = await supabase
      .from("camp_category_links")
      .delete()
      .eq("camp_id", recordId)
      .in("category_id", removeCats);
    if (rmLinksErr) {
      return {
        ok: false,
        id: recordId,
        message: `Camp "${d.name}" was saved, but old category links could not be removed: ${rmLinksErr.message}`
      };
    }
  }

  if (uniqueCatIds.length > 0) {
    // Sync per-category sort_order: use explicit admin value (>= 1) if provided, else preserve existing or append
    const rowsToUpsert: Array<{ camp_id: string; category_id: string; sort_order: number }> = [];
    for (const cid of uniqueCatIds) {
      const explicitOrder = d.category_sort_orders?.[cid];
      if (typeof explicitOrder === "number" && Number.isInteger(explicitOrder) && explicitOrder >= 1) {
        rowsToUpsert.push({ camp_id: recordId, category_id: cid, sort_order: explicitOrder });
      } else if (existingOrder.has(cid)) {
        rowsToUpsert.push({ camp_id: recordId, category_id: cid, sort_order: Math.max(1, existingOrder.get(cid)!) });
      } else {
        const { data: maxRow } = await supabase
          .from("camp_category_links")
          .select("sort_order")
          .eq("category_id", cid)
          .order("sort_order", { ascending: false })
          .limit(1)
          .maybeSingle();
        rowsToUpsert.push({
          camp_id: recordId,
          category_id: cid,
          sort_order: Math.max(1, ((maxRow?.sort_order as number | undefined) ?? 0) + 1)
        });
      }
    }
    const { error: upsertLinksErr } = await supabase
      .from("camp_category_links")
      .upsert(rowsToUpsert, { onConflict: "camp_id,category_id" });
    if (upsertLinksErr) {
      return {
        ok: false,
        id: recordId,
        message: `Camp "${d.name}" was saved, but assigning its categories failed: ${upsertLinksErr.message}`
      };
    }
  }

  // Check whether this published camp is reachable under at least one visible category
  let warning: string | undefined;
  if (d.status === "draft") {
    warning = "Saved as a Draft — it is visible in the Admin Panel, but hidden from the public website until you change Status to Published.";
  } else if (d.status === "published") {
    if (uniqueCatIds.length === 0) {
      warning = "This camp is published, but it has no category ticked — it cannot be opened publicly until you add it to a visible category.";
    } else {
      const { data: vis } = await supabase
        .from("camp_categories")
        .select("id")
        .in("id", uniqueCatIds)
        .eq("visible", true)
        .is("deleted_at", null);
      if (!vis || vis.length === 0) {
        warning = "This camp is published, but all of its categories are currently hidden — it cannot be opened publicly.";
      }
    }
  }

  await logAudit({
    actorEmail: session.email,
    action: d.id ? "camp.update" : "camp.create",
    entityType: "camp",
    entityId: recordId,
    metadata: { status: d.status, slug: d.slug, oldSlug: oldSlug || undefined, categoryCount: uniqueCatIds.length }
  });
  revalidateCamps();

  return {
    ok: true,
    id: recordId,
    message: `Saved "${d.name}" (${d.status}).`,
    warning
  };
}

export async function duplicateCampAction(id: string): Promise<CampActionResult> {
  const { session, supabase } = await getAuthedDb();
  const { data: src } = await supabase
    .from("camps")
    .select("*")
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();

  if (!src) return { ok: false, message: "Camp not found." };

  const { data: srcLinks } = await supabase
    .from("camp_category_links")
    .select("category_id, sort_order")
    .eq("camp_id", id);

  const suffix = randomUUID().slice(0, 6);
  const newSlug = `${String(src.slug).slice(0, 76)}-copy-${suffix}`;

  // Clear PDF path on copy so deleting the duplicate never deletes the original camp's PDF
  const { data: copy, error } = await supabase
    .from("camps")
    .insert({
      name: `${src.name} (Copy)`,
      slug: newSlug,
      location: src.location,
      short_summary: src.short_summary,
      overview: src.overview,
      duration: src.duration,
      dates: src.dates,
      age_group: src.age_group,
      highlights: src.highlights,
      inclusions: src.inclusions,
      exclusions: src.exclusions,
      things_to_carry: src.things_to_carry,
      faqs: Array.isArray(src.faqs) ? src.faqs : [],
      price_paise: src.price_paise,
      price_note: src.price_note,
      hero_media_id: src.hero_media_id,
      gallery_media_ids: src.gallery_media_ids,
      gallery_captions: src.gallery_captions ?? {},
      gallery_cover_media_id: src.gallery_cover_media_id ?? null,
      itinerary_pdf_path: "",
      itinerary_pdf_name: "",
      brochure_drive_url: src.brochure_drive_url ?? "",
      canonical_category_id: src.canonical_category_id,
      is_placeholder: src.is_placeholder,
      status: "draft",
      seo_title: src.seo_title,
      seo_description: src.seo_description
    })
    .select("id")
    .single();

  if (error || !copy) {
    return { ok: false, message: error?.message ?? "Could not duplicate camp." };
  }

  if (srcLinks && srcLinks.length > 0) {
    const { error: dupLinkErr } = await supabase.from("camp_category_links").insert(
      srcLinks.map((l) => ({
        camp_id: copy.id,
        category_id: l.category_id,
        sort_order: l.sort_order + 1
      }))
    );
    if (dupLinkErr) {
      return {
        ok: false,
        id: copy.id as string,
        message: `Camp duplicated, but copying category links failed: ${dupLinkErr.message}`
      };
    }
  }

  await logAudit({
    actorEmail: session.email,
    action: "camp.duplicate",
    entityType: "camp",
    entityId: copy.id as string,
    metadata: { sourceId: id }
  });
  revalidateCamps();

  return {
    ok: true,
    id: copy.id as string,
    message: "Camp duplicated as a draft. Upload an itinerary PDF if needed."
  };
}

export async function toggleCampStatusAction(
  id: string,
  status: "draft" | "published" | "archived"
): Promise<CampActionResult> {
  const { session, supabase } = await getAuthedDb();
  const { error } = await supabase
    .from("camps")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) return { ok: false, message: error.message };

  let warning: string | undefined;
  if (status === "published") {
    const { data: links } = await supabase
      .from("camp_category_links")
      .select("category_id, camp_categories!inner(visible, deleted_at)")
      .eq("camp_id", id);
    const hasVisible = (links ?? []).some((l) => {
      const cat = l.camp_categories as unknown as { visible: boolean; deleted_at: string | null } | null;
      return cat && cat.visible && !cat.deleted_at;
    });
    if (!hasVisible) {
      warning = "This camp is published, but has no visible category yet — assign it to a visible category so visitors can open it.";
    }
  }

  await logAudit({
    actorEmail: session.email,
    action: "camp.status",
    entityType: "camp",
    entityId: id,
    metadata: { status }
  });
  revalidateCamps();
  return { ok: true, message: `Status updated to ${status}.`, warning };
}

export async function deleteCampAction(id: string): Promise<CampActionResult> {
  const { session, supabase } = await getAuthedDb();
  const { data: camp } = await supabase
    .from("camps")
    .select("name, itinerary_pdf_path")
    .eq("id", id)
    .maybeSingle();

  const pdfPath = (camp?.itinerary_pdf_path as string) ?? "";

  const { error } = await supabase
    .from("camps")
    .update({
      deleted_at: new Date().toISOString(),
      status: "archived",
      itinerary_pdf_path: "",
      itinerary_pdf_name: "",
      updated_at: new Date().toISOString()
    })
    .eq("id", id);

  if (error) return { ok: false, message: error.message };

  if (pdfPath) await removeStoredPdf(pdfPath);

  await logAudit({
    actorEmail: session.email,
    action: "camp.delete",
    entityType: "camp",
    entityId: id,
    metadata: { name: camp?.name }
  });
  revalidateCamps();

  return { ok: true, message: `Deleted camp "${camp?.name ?? ""}".` };
}

/* ---------------- CAMP SETTINGS & LABELS ---------------- */

export async function saveCampSettingsAction(payload: unknown): Promise<CampActionResult> {
  const { session, supabase } = await getAuthedDb();
  const parsed = campSettingsSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Check label fields." };
  }

  const { error } = await supabase
    .from("site_settings")
    .update({ camp_settings: parsed.data, updated_at: new Date().toISOString() })
    .eq("id", 1);

  if (error) return { ok: false, message: error.message };

  await logAudit({
    actorEmail: session.email,
    action: "camp_settings.update",
    entityType: "site_settings",
    entityId: "1"
  });
  revalidateCamps();
  return { ok: true, message: "Camp labels and headings saved and live." };
}
