import Link from "next/link";
import { getLaunchCopy } from "@/lib/content";
export default async function NotFound() {
  const { notFound } = await getLaunchCopy();
  return <main id="main" className="container section-space"><h1>{notFound.title}</h1>
    <p>{notFound.text}</p><Link className="button" href="/">{notFound.home}</Link>
  </main>;
}
