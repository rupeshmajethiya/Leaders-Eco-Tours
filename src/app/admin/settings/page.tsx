
import { requireAdmin } from "@/lib/auth/require-admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AdminShell } from "@/components/admin-shell";
import { SettingsTabs } from "@/components/admin/settings-tabs";
import { SettingsEditor, type SettingsModel } from "@/components/admin/settings-editor";
import { HeroImageSetting } from "@/components/admin/hero-image-setting";
import {
  HeroCarouselSetting,
  type AdminHeroSlide
} from "@/components/admin/hero-carousel-setting";
import { WhyChooseSetting } from "@/components/admin/why-choose-setting";
import { IntroSetting } from "@/components/admin/intro-setting";
import { FaqDocumentSetting } from "@/components/admin/faq-document-setting";
import { FooterBuilderSetting } from "@/components/admin/footer-builder-setting";
import { mergeFooterBuilderState } from "@/lib/content/footer-builder";
import { site as fallbackSite } from "@/content/site";
import { safety as fallbackSafety } from "@/content/safety";
import { heroImage as defaultHeroImage } from "@/content/imagery";
import { mergeNavigationItems } from "@/lib/content/navigation";
import { mergeWhyChoose } from "@/lib/content/why-choose";
import { mergeIntroSettings } from "@/lib/content/intro";
import { mergeHeroCarouselSlides } from "@/lib/content/hero-carousel";
import { resolveMediaUrl, resolveMediaUrlsBatch } from "@/lib/content/media-url";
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
  const footerBuilderRaw = mergeFooterBuilderState(data?.footer_settings).draft;
  const footerMediaIds = Array.from(
    new Set(
      [
        footerBuilderRaw.logoMediaId,
        footerBuilderRaw.background?.mediaId,
        footerBuilderRaw.landscapeBand?.mediaId
      ].filter((id): id is string => Boolean(id))
    )
  );
  const footerMediaUrlMap = new Map<string, string>();
  if (supabase && footerMediaIds.length > 0) {
    const { data: fMediaRows } = await supabase
      .from("media")
      .select("id, path")
      .in("id", footerMediaIds)
      .is("deleted_at", null);
    const { urls } = await resolveMediaUrlsBatch(
      (fMediaRows ?? []).map((r) => r.path as string).filter(Boolean)
    );
    for (const r of fMediaRows ?? []) {
      const u = urls.get(r.path as string);
      if (u) footerMediaUrlMap.set(r.id as string, u);
    }
  }
  const footerBuilder = {
    ...footerBuilderRaw,
    logoUrl:
      (footerBuilderRaw.logoMediaId && footerMediaUrlMap.get(footerBuilderRaw.logoMediaId)) ||
      (footerBuilderRaw.logoUrl?.startsWith("blob:") ? "" : footerBuilderRaw.logoUrl),
    background: footerBuilderRaw.background
      ? {
          ...footerBuilderRaw.background,
          imageUrl:
            (footerBuilderRaw.background.mediaId &&
              footerMediaUrlMap.get(footerBuilderRaw.background.mediaId)) ||
            (footerBuilderRaw.background.imageUrl?.startsWith("blob:")
              ? ""
              : footerBuilderRaw.background.imageUrl)
        }
      : undefined,
    landscapeBand: footerBuilderRaw.landscapeBand
      ? {
          ...footerBuilderRaw.landscapeBand,
          imageUrl:
            (footerBuilderRaw.landscapeBand.mediaId &&
              footerMediaUrlMap.get(footerBuilderRaw.landscapeBand.mediaId)) ||
            (footerBuilderRaw.landscapeBand.imageUrl?.startsWith("blob:")
              ? ""
              : footerBuilderRaw.landscapeBand.imageUrl)
        }
      : undefined
  };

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

  // Load all carousel slides, including disabled slides, for Admin Panel management.
  const carouselSlides = mergeHeroCarouselSlides(data?.hero_settings);
  const initialHeroSlides: AdminHeroSlide[] = [];

  if (carouselSlides.length > 0 && supabase) {
    const mediaIds = carouselSlides.map((slide) => slide.mediaId);

    const { data: carouselMedia } = await supabase
      .from("media")
      .select("id, path, alt")
      .in("id", mediaIds)
      .is("deleted_at", null);

    const mediaById = new Map(
      (carouselMedia ?? []).map((media) => [media.id, media])
    );

    const resolvedSlides = await Promise.all(
      carouselSlides.map(async (slide) => {
        const media = mediaById.get(slide.mediaId);
        let previewUrl = "";

        if (media?.path) {
          previewUrl = (await resolveMediaUrl(media.path as string)) ?? "";
        }

        return {
          id: slide.id,
          mediaId: slide.mediaId,
          alt: slide.alt || (media?.alt as string) || "",
          enabled: slide.enabled,
          sortOrder: slide.sortOrder,
          previewUrl
        };
      })
    );

    initialHeroSlides.push(...resolvedSlides);
  }

  const safetyPoints =
    Array.isArray(data?.safety_points) && data.safety_points.length > 0
      ? data.safety_points.map((pt: {
          id: string;
          text: string;
          placement: "safety" | "parent";
        }) => ({
          id: pt.id,
          text: pt.text,
          placement: pt.placement
        }))
      : fallbackSafety.map((pt) => ({
          id: pt.id,
          text: pt.text,
          placement: pt.placement
        }));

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
      <SettingsTabs
        homepage={
          <>
            <HeroImageSetting
              initialMediaId={heroMediaId}
              initialImageUrl={heroPreviewUrl}
              defaultImageUrl={defaultHeroImage.src}
            />
            <HeroCarouselSetting initialSlides={initialHeroSlides} />
            <IntroSetting initial={introSettings} />
            <WhyChooseSetting initial={whyChoose} />
          </>
        }
        footer={<FooterBuilderSetting initial={footerBuilder} />}
        faqs={<FaqDocumentSetting initialUrl={campSettings.faqDocumentUrl ?? ""} />}
        editor={<SettingsEditor initial={initial} />}
      />
    </AdminShell>
  );
}
