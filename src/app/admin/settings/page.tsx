import { requireAdmin } from "@/lib/auth/require-admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AdminShell } from "@/components/admin-shell";
import { SettingsEditor, type SettingsModel } from "@/components/admin/settings-editor";
import { HeroImageSetting } from "@/components/admin/hero-image-setting";
import { WhyChooseSetting } from "@/components/admin/why-choose-setting";
import { IntroSetting } from "@/components/admin/intro-setting";
import { HomepageContentSetting } from "@/components/admin/homepage-content-setting";
import { FooterBackgroundSetting } from "@/components/admin/footer-background-setting";
import { site as fallbackSite } from "@/content/site";
import { safety as fallbackSafety } from "@/content/safety";
import { heroImage as defaultHeroImage } from "@/content/imagery";
import { mergeNavigationItems } from "@/lib/content/navigation";
import { mergeWhyChoose } from "@/lib/content/why-choose";
import { mergeIntroSettings } from "@/lib/content/intro";
import { mergeHomepageContentSettings } from "@/lib/content/homepage-content";
import { mergeFooterBackgroundSettings } from "@/lib/content/footer-settings";
import { resolveMediaUrl } from "@/lib/content/media-url";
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
  const navigationItems = mergeNavigationItems(data?.navigation_labels, campSettings.navLabel);
  const whyChoose = mergeWhyChoose(data?.why_choose_settings);
  const introSettings = mergeIntroSettings(data?.intro_settings);
  const homepageContent = mergeHomepageContentSettings(data?.homepage_content_settings);
  const footerSettings = mergeFooterBackgroundSettings(data?.footer_settings);
  const heroMediaId =
    data?.hero_settings &&
    typeof data.hero_settings === "object" &&
    typeof (data.hero_settings as { mediaId?: unknown }).mediaId === "string" &&
    (data.hero_settings as { mediaId: string }).mediaId.trim()
      ? (data.hero_settings as { mediaId: string }).mediaId.trim()
      : null;

  let heroPreviewUrl = defaultHeroImage.src;
  if (heroMediaId && supabase) {
    const { data: mediaRow } = await supabase
      .from("media")
      .select("path")
      .eq("id", heroMediaId)
      .is("deleted_at", null)
      .maybeSingle();
    if (mediaRow?.path) {
      const resolved = await resolveMediaUrl(mediaRow.path as string);
      if (resolved) heroPreviewUrl = resolved;
    }
  }
  let footerPreviewUrl = "";
  if (footerSettings.mediaId && supabase) {
    const { data: mediaRow } = await supabase
      .from("media")
      .select("path")
      .eq("id", footerSettings.mediaId)
      .is("deleted_at", null)
      .maybeSingle();
    if (mediaRow?.path) {
      const resolved = await resolveMediaUrl(mediaRow.path as string);
      if (resolved) footerPreviewUrl = resolved;
    }
  }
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
    navigation_items: navigationItems
  };

  return (
    <AdminShell session={session} active="settings" title="Site settings">
      <div className="admin-stack">
        <HeroImageSetting
          initialMediaId={heroMediaId}
          initialImageUrl={heroPreviewUrl}
          defaultImageUrl={defaultHeroImage.src}
        />
        <FooterBackgroundSetting
          initialSettings={footerSettings}
          initialImageUrl={footerPreviewUrl}
        />
        <IntroSetting initial={introSettings} />
        <HomepageContentSetting initial={homepageContent} />
        <WhyChooseSetting initial={whyChoose} />
        <SettingsEditor initial={initial} />
      </div>
    </AdminShell>
  );
}
