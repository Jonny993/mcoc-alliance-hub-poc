"use client";

import { Badge } from "@mcoc/ui/badge";
import { GuideImage, StepGuide, type GuideArrow, type GuideStep } from "@mcoc/ui/step-guide";
import { Keyboard, Map as MapIcon, Pencil, Route, Save } from "lucide-react";
import { Fragment } from "react";

import { quickFillSteps } from "./content";

/** The pictures are crops of x 380-2240 and y 100-1015 of a 2556 x 1179 screenshot. */
const view = [380, 100, 1860, 915] as const;
const arrows: Record<string, GuideArrow> = {
  "quick-fill-1": {
    viewBox: view,
    points: [
      [455, 300],
      [1275, 880],
    ],
  },
  "quick-fill-2": {
    viewBox: view,
    points: [
      [1540, 888],
      [1780, 860],
      [1915, 730],
      [1800, 540],
      [1500, 380],
      [1215, 200],
    ],
  },
  "quick-fill-3": {
    viewBox: view,
    points: [
      [500, 370],
      [1350, 940],
    ],
  },
  "quick-fill-4": {
    viewBox: view,
    points: [
      [1735, 930],
      [1880, 880],
      [1910, 720],
      [1700, 520],
      [1400, 400],
      [1115, 320],
    ],
  },
};

// A step shows its icon while it has no picture.
const icons = [Keyboard, Route, Route, Route, Route, Route, Route, Route, Keyboard, Pencil, Save];

/** The legs of the walk, in order: what to look at on the map and the nodes to fill. */
const legs: readonly { where: string; nodes: string }[] = [
  { where: "First column, down", nodes: "1 \u2192 9" },
  { where: "Next column, back up", nodes: "18 \u2192 10" },
  { where: "Down again", nodes: "19 \u2192 27" },
  { where: "Back up", nodes: "36 \u2192 28" },
  { where: "Left island", nodes: "40 \u2192 42" },
  { where: "Right island", nodes: "37 \u2192 39" },
  { where: "Centre island", nodes: "43 \u2192 45" },
  { where: "Diamond: left, then right", nodes: "46, 48, 47, 49" },
  { where: "Boss", nodes: "50" },
];

/** The order of the nodes as a short list, so it can be checked against the game map. */
function NodeRoute() {
  return (
    <dl className="border-line grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-2 rounded-md border p-3">
      {legs.map((leg, index) => (
        <Fragment key={leg.where}>
          <dt className="text-small flex items-center gap-2">
            <Badge tone="accent">{index + 1}</Badge>
            {leg.where}
          </dt>
          <dd className="text-body-strong tabular-nums">{leg.nodes}</dd>
        </Fragment>
      ))}
    </dl>
  );
}

/** The steps with their pictures: the guide of the quick fill and the Guide section show the same. */
export function quickFillGuideSteps(imageUrls: Readonly<Record<string, string>>): GuideStep[] {
  return quickFillSteps.map((step, index) => {
    const Icon = icons[index] ?? MapIcon;
    const src = step.image ? imageUrls[step.image] : undefined;
    return {
      title: step.title,
      body: step.body,
      icon: <Icon />,
      media: step.route ? (
        <NodeRoute />
      ) : src && step.image ? (
        <GuideImage key={src} src={src} alt={step.title} arrow={arrows[step.image]} />
      ) : undefined,
    };
  });
}

/** How the war quick fill works, one step at a time. */
export function QuickFillGuide({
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
      steps={quickFillGuideSteps(imageUrls)}
    />
  );
}
