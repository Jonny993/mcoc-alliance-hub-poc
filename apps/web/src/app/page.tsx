import { redirect } from "next/navigation";

/** The war plan is the home of the app. */
export default function HomePage() {
  redirect("/war");
}
