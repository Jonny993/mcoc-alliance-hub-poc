import type { Route } from "next";
import { redirect } from "next/navigation";

/** /<tag> alone opens the war plan. */
export default async function AlliancePage({ params }: PageProps<"/[alliance]">) {
  redirect(`/${(await params).alliance}/war` as Route);
}
