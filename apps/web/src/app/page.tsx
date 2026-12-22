import { redirect } from "next/navigation";

/** The hub, where the viewer chooses an alliance, is the home of the app. */
export default function HomePage() {
  redirect("/hub");
}
