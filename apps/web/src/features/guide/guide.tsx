"use client";

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@mcoc/ui/accordion";
import { StepGuide, type GuideStep } from "@mcoc/ui/step-guide";
import { useEffect } from "react";

import { battleDeckGuideSteps } from "./battle-deck-tutorial";
import type { GuideRole, GuideTopic } from "./content";
import { guideFor } from "./content";
import { quickFillGuideSteps } from "./quick-fill-guide";

/** A topic's steps for the screen: a tutorial takes the place of the step that names it. */
function stepsOf(topic: GuideTopic, imageUrls: Readonly<Record<string, string>>): GuideStep[] {
  return topic.steps.flatMap((step): GuideStep[] => {
    if ("tutorial" in step) {
      return step.tutorial === "battle-deck"
        ? battleDeckGuideSteps(imageUrls)
        : quickFillGuideSteps(imageUrls);
    }
    return [{ title: step.title, body: step.body }];
  });
}

/** How to use the app: one guide for everybody, with what each role can do shown to that role. */
export function Guide({
  role,
  topic,
  imageUrls,
}: {
  role: GuideRole;
  /** The part a screen asked for with its "?": opened and scrolled into view. */
  topic?: string | undefined;
  /** Address of the pictures of the tutorials, by name. */
  imageUrls: Readonly<Record<string, string>>;
}) {
  const topics = guideFor(role);
  useEffect(() => {
    if (topic) document.getElementById(`guide-${topic}`)?.scrollIntoView({ block: "start" });
  }, [topic]);
  return (
    <Accordion
      type="multiple"
      defaultValue={
        topic && topics.some((item) => item.id === topic)
          ? [topic]
          : topics.slice(0, 1).map((item) => item.id)
      }
      className="flex flex-col gap-3"
    >
      {topics.map((item) => (
        <AccordionItem key={item.id} id={`guide-${item.id}`} value={item.id}>
          <AccordionTrigger>{item.title}</AccordionTrigger>
          <AccordionContent>
            <StepGuide steps={stepsOf(item, imageUrls)} />
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
