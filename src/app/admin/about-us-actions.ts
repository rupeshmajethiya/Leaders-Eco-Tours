"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { logAudit } from "@/lib/admin/audit";
import { aboutSectionSchema, mergeAboutPageData } from "@/lib/content/about-us";
import type { ActionState } from "@/app/admin/actions";

const sectionsPayloadSchema = z.array(aboutSectionSchema).max(50);

async function persistAboutPage(
  mode: "draft" | "publish",
  rawSections: unknown
): Promise<ActionState> {
  const session = await requireAdmin("editor");
  const parsed = sectionsPayloadSchema.safeParse(rawSections);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Check the About Us sections."
    };
  }

  const supabase = await createSupabaseServerClient();
  const db = createSupabaseAdminClient() ?? supabase;
  if (!db) return { ok: false, message: "Database is not configured." };

  const { data: current, error: readErr } = await db
    .from("site_settings")
    .select("homepage_content_settings")
    .eq("id", 1)
    .maybeSingle();

  if (readErr) {
    return { ok: false, message: `Could not read settings: ${readErr.message}` };
  }

  const existingContainer =
    current?.homepage_content_settings &&
    typeof current.homepage_content_settings === "object"
      ? (current.homepage_content_settings as Record<string, unknown>)
      : {};

  const existingAbout = mergeAboutPageData(existingContainer);
  const nextAbout =
    mode === "publish"
      ? { draft: parsed.data, published: parsed.data }
      : { draft: parsed.data, published: existingAbout.published };

  const { error: updateErr } = await db
    .from("site_settings")
    .update({
      homepage_content_settings: {
        ...existingContainer,
        aboutPage: nextAbout
      },
      updated_at: new Date().toISOString()
    })
    .eq("id", 1);

  if (updateErr) {
    return { ok: false, message: `Save failed: ${updateErr.message}` };
  }

  await logAudit({
    actorEmail: session.email,
    action: mode === "publish" ? "about_us.publish" : "about_us.save_draft",
    entityType: "site_settings",
    entityId: "1"
  });

  revalidatePath("/admin/about-us");
  revalidatePath("/admin/about-us/preview");
  if (mode === "publish") {
    revalidatePath("/about-us");
  }

  return {
    ok: true,
    message:
      mode === "publish"
        ? "About Us page published live to /about-us."
        : "Draft saved. Live /about-us page is unchanged."
  };
}

export async function saveAboutUsDraftAction(sections: unknown): Promise<ActionState> {
  return persistAboutPage("draft", sections);
}

export async function publishAboutUsAction(sections: unknown): Promise<ActionState> {
  return persistAboutPage("publish", sections);
}
