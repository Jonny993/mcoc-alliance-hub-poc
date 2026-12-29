import { redirect } from "next/navigation";

import { landingPath } from "@/features/guide/landing";

/** /<tag> alone opens the war plan, or the roster with the tour for somebody new. */
export default async function AlliancePage({ params }: PageProps<"/[alliance]">) {
  redirect(await landingPath((await params).alliance));
}
