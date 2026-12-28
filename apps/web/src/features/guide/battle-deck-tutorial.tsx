"use client";

import { GuideImage, StepGuide, type GuideStep } from "@mcoc/ui/step-guide";
import { ClipboardCheck, Images, Layers, TriangleAlert } from "lucide-react";

import { battleDeckSteps } from "./content";

// A step shows its icon while it has no picture.
const icons = [Layers, Layers, Layers, Layers, Images, Images, ClipboardCheck];

/** The steps with their pictures: the tutorial of the import and the Guide section show the same. */
export function battleDeckGuideSteps(imageUrls: Readonly<Record<string, string>>): GuideStep[] {
  return battleDeckSteps.map((step, index) => {
    const Icon = icons[index] ?? Images;
    const src = step.image ? imageUrls[step.image] : undefined;
    return {
      title: step.title,
      body: step.warning ? (
        <div className="flex flex-col gap-2">
          <p className="border-danger text-danger text-body-strong flex items-center justify-center gap-2 rounded-md border-2 p-3">
            <TriangleAlert aria-hidden className="size-5 shrink-0" />
            {step.warning}
          </p>
          <p>{step.body}</p>
        </div>
      ) : (
        step.body
      ),
      icon: <Icon />,
      media: src ? <GuideImage key={src} src={src} alt={step.title} /> : undefined,
    };
  });
}

/** How to take Battlegrounds Deck screenshots, one step at a time. */
export function BattleDeckTutorial({
  imageUrls,
  onDone,
}: {
  /** Address of each step's picture, by name. */
  imageUrls: Readonly<Record<string, string>>;
  onDone: () => void;
}) {
  return (
    <StepGuide
      layout="pages"
      doneLabel="Ok, I know how"
      onDone={onDone}
      steps={battleDeckGuideSteps(imageUrls)}
    />
  );
}
