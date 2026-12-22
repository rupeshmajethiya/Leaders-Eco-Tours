import type { Metadata } from "next";
export async function generateMetadata(): Promise<Metadata> { const copy = await getEnquiryCopy(); return { title: copy.privacy.heading, alternates: { canonical: "/privacy" } }; }
import { getEnquiryCopy } from "@/lib/content";
export default async function PrivacyPage() {
  const copy = await getEnquiryCopy();
  return <main id="main" className="container section-space"><h1>{copy.privacy.heading}</h1>
    <div className="prose-copy">{copy.privacy.paragraphs.map(text => <p key={text}>{text}</p>)}</div>
  </main>;
}

