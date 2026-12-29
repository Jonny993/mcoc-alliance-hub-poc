import { HelpButton } from "@mcoc/ui/help-button";
import type { Route } from "next";
import Link from "next/link";

import { guideHref, type GuideTopicId } from "./topics";

/** The "?" beside a screen title: the guide, open at the part about this screen. */
export function GuideHelp({ topic }: { topic: GuideTopicId }) {
  return (
    <HelpButton
      linkAs={Link}
      // The arrow of the header brings the person back to this screen.
      data-back
      data-tour="help"
      href={guideHref(topic) as Route}
    />
  );
}
