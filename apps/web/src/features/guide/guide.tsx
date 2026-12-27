"use client";

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@mcoc/ui/accordion";
import { StepGuide, type GuideStep } from "@mcoc/ui/step-guide";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@mcoc/ui/tabs";

import { battleDeckGuideSteps } from "./battle-deck-tutorial";
import { guideTopics, type GuideAudience } from "./content";
import { quickFillGuideSteps } from "./quick-fill-guide";

const audiences: readonly { value: GuideAudience; label: string }[] = [
  { value: "member", label: "Member" },
  { value: "officer", label: "Officer" },
];

/** The first steps in the app, for members and for officers. */
export function Guide({
  initial,
  imageUrls,
}: {
  initial: GuideAudience;
  /** Address of the pictures of the tutorials, by name. */
  imageUrls: Readonly<Record<string, string>>;
}) {
  // The tutorials that also open where they are needed: the same steps, always at hand here.
  const tutorials: Record<GuideAudience, { id: string; title: string; steps: GuideStep[] }> = {
    member: {
      id: "battle-deck",
      title: "Take Battle Deck screenshots",
      steps: battleDeckGuideSteps(imageUrls),
    },
    officer: {
      id: "quick-fill",
      title: "Quick fill the enemy defenders",
      steps: quickFillGuideSteps(imageUrls),
    },
  };
  return (
    <Tabs defaultValue={initial} className="flex flex-col gap-4">
      <TabsList aria-label="Guide for">
        {audiences.map(({ value, label }) => (
          <TabsTrigger key={value} value={value}>
            {label}
          </TabsTrigger>
        ))}
      </TabsList>
      {audiences.map(({ value }) => (
        <TabsContent key={value} value={value}>
          <Accordion
            type="multiple"
            defaultValue={guideTopics[value].slice(0, 1).map((topic) => topic.id)}
            className="flex flex-col gap-3"
          >
            {[...guideTopics[value], tutorials[value]].map((topic) => (
              <AccordionItem key={topic.id} value={topic.id}>
                <AccordionTrigger>{topic.title}</AccordionTrigger>
                <AccordionContent>
                  <StepGuide steps={topic.steps} />
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </TabsContent>
      ))}
    </Tabs>
  );
}
