import Link from "next/link";
import { PageTitleStrip } from "@/components/page-title-strip";
import { getLaunchCopy } from "@/lib/content";

export default async function NotFound() {
  const { notFound } = await getLaunchCopy();
  return (
    <main id="main">
      <PageTitleStrip title={notFound.title} description={notFound.text} />
      <div className="container section-space">
        <Link className="button" href="/">
          {notFound.home}
        </Link>
      </div>
    </main>
  );
}
