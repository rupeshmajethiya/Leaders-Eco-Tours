import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth/require-admin";

export const dynamic = "force-dynamic";

/** Old Programmes admin screen is replaced by the new Camps system. */
export default async function AdminProgrammesRedirect() {
  await requireAdmin("editor");
  redirect("/admin/camps");
}
