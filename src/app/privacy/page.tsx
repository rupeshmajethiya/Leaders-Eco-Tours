import type { Metadata } from "next";
import { PageTitleStrip } from "@/components/page-title-strip";
import { getEnquiryCopy } from "@/lib/content";

export async function generateMetadata(): Promise<Metadata> {
  const copy = await getEnquiryCopy();
  return { title: copy.privacy.heading, alternates: { canonical: "/privacy" } };
}

export default async function PrivacyPage() {
  const copy = await getEnquiryCopy();
  return (
    <main id="main">
      <PageTitleStrip title={copy.privacy.heading} />
      <div className="container section-space privacy-content">
        <div className="prose-copy">
          {copy.privacy.paragraphs.map((text) => (
            <p key={text}>{text}</p>
          ))}
        </div>
      </div>
    </main>
  );
}

