import { requireAdmin } from "@/lib/auth/require-admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AdminShell } from "@/components/admin-shell";
import { SettingsEditor, type SettingsModel } from "@/components/admin/settings-editor";
import { site as fallbackSite } from "@/content/site";
import { safety as fallbackSafety } from "@/content/safety";
import { mergeNavigationLabels } from "@/lib/content/navigation";
import { mergeCampSettings } from "@/lib/camps/defaults";
import "../admin.css";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const session = await requireAdmin("owner");
  const supabase = await createSupabaseServerClient();

  const { data } = supabase
    ? await supabase
        .from("site_settings")
        .select("*")
        .eq("id", 1)
        .maybeSingle()
    : { data: null };

  const socials = (data?.social_links as Record<string, string> | null) ?? {};
  const campSettings = mergeCampSettings(data?.camp_settings);
  const navigationLabels = mergeNavigationLabels(data?.navigation_labels, campSettings.navLabel);
  const safetyPoints = Array.isArray(data?.safety_points) && data.safety_points.length > 0
    ? data.safety_points.map((pt: { id: string; text: string; placement: "safety" | "parent" }) => ({
        id: pt.id,
        text: pt.text,
        placement: pt.placement
      }))
    : fallbackSafety.map((pt) => ({ id: pt.id, text: pt.text, placement: pt.placement }));

  const initial: SettingsModel = {
    name: (data?.name as string) ?? fallbackSite.name,
    tagline: (data?.tagline as string) ?? fallbackSite.tagline,
    hero_line: (data?.hero_line as string) ?? fallbackSite.heroLine.text,
    phone: (data?.phone as string) ?? fallbackSite.phone,
    phone_href: (data?.phone_href as string) ?? fallbackSite.phoneHref,
    whatsapp: (data?.whatsapp as string) ?? fallbackSite.whatsapp,
    email: (data?.email as string) || fallbackSite.email,
    address: (data?.address as string) ?? "",
    social_instagram: socials.instagram ?? "",
    social_facebook: socials.facebook ?? "",
    social_youtube: socials.youtube ?? "",
    safety_points: safetyPoints,
    navigation_labels: navigationLabels
  };

  return (
    <AdminShell session={session} active="settings" title="Site settings">
      <SettingsEditor initial={initial} />
    </AdminShell>
  );
}
