"use client";

import { GuideImage, StepGuide } from "@mcoc/ui/step-guide";
import { ClipboardCheck, Images, Layers } from "lucide-react";

import { battleDeckSteps } from "./content";

// A step shows its icon while it has no picture.
const icons = [Layers, Layers, Images, Images, ClipboardCheck];

/** How to take Battle Deck screenshots, one step at a time. */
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
      steps={battleDeckSteps.map((step, index) => {
        const Icon = icons[index] ?? Images;
        const src = step.image ? imageUrls[step.image] : undefined;
        return {
          title: step.title,
          body: step.body,
          icon: <Icon />,
          media: src ? <GuideImage key={src} src={src} alt={step.title} /> : undefined,
        };
      })}
    />
  );
}
