"use client";

import { useId, useState, type ReactNode } from "react";

import { cn } from "../lib/cn";
import { Button } from "./button";

export interface GuideStep {
  title: string;
  /** A sentence or two under the title. */
  body?: ReactNode;
  /** Small picture of the control to look for, usually a lucide icon. */
  icon?: ReactNode;
  /** Illustration: an `img` (screenshot, GIF) or a `video`. It is fitted to the width. */
  media?: ReactNode;
}

export interface StepGuideProps {
  steps: readonly GuideStep[];
  /**
   * `list` shows every step at once, for something done while reading (installing the app).
   * `pages` shows one step at a time with Back and Next, for a tutorial with large illustrations.
   * It fills the height of a flex column: the buttons stay at the bottom and the step scrolls above
   * them, so they do not move from one step to the next. Give the container a fixed height.
   */
  layout?: "list" | "pages";
  /** `pages` only: the button of the last step. */
  doneLabel?: string;
  /** `pages` only: called by that button. Without it the last step has no button. */
  onDone?: () => void;
  className?: string;
}

/** A picture never passes the width of its step; how tall it may be depends on the layout. */
const mediaBase =
  "[&_img]:max-w-full [&_img]:rounded-md [&_img]:object-contain [&_video]:max-w-full [&_video]:rounded-md";
/** In a list the picture lines up with the text and stays small, so the steps are easy to scan. */
const listMediaClass = `${mediaBase} [&_img]:max-h-[32dvh] [&_video]:max-h-[32dvh]`;
/** One step at a time: the picture is the centre of the page. */
const pagesMediaClass = `${mediaBase} flex justify-center [&_img]:max-h-[45dvh] [&_video]:max-h-[45dvh]`;

/** An arrow drawn over a picture, in the coordinates of `viewBox` (x, y, width, height). */
export interface GuideArrow {
  viewBox: readonly [number, number, number, number];
  /** The path of the arrow, from tail to head. */
  points: readonly (readonly [number, number])[];
}

function ArrowOverlay({ arrow }: { arrow: GuideArrow }) {
  const id = useId();
  const [x, y, w, h] = arrow.viewBox;
  const d = arrow.points.map(([px, py], i) => `${i === 0 ? "M" : "L"}${px} ${py}`).join(" ");
  return (
    <svg
      aria-hidden
      viewBox={`${x} ${y} ${w} ${h}`}
      className="pointer-events-none absolute inset-0 size-full"
    >
      <defs>
        <marker
          id={id}
          viewBox="0 0 10 10"
          refX="6"
          refY="5"
          markerWidth="3.2"
          markerHeight="3.2"
          orient="auto-start-reverse"
        >
          <path d="M0 0 L10 5 L0 10 z" fill="#6ad34a" />
        </marker>
      </defs>
      <path
        d={d}
        fill="none"
        stroke="#6ad34a"
        strokeWidth="26"
        strokeLinecap="round"
        strokeLinejoin="round"
        markerEnd={`url(#${id})`}
      />
    </svg>
  );
}

/**
 * A picture for a step, with an optional arrow drawn over it. One that cannot be loaded (not
 * uploaded yet, no network) takes no room instead of showing a broken image.
 */
export function GuideImage({
  src,
  alt,
  arrow,
}: {
  src: string;
  alt: string;
  arrow?: GuideArrow | undefined;
}) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  const image = (
    <img src={src} alt={alt} loading="lazy" decoding="async" onError={() => setFailed(true)} />
  );
  if (!arrow) return image;
  return (
    <span className="relative block w-fit max-w-full">
      {image}
      <ArrowOverlay arrow={arrow} />
    </span>
  );
}

function IconTile({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "bg-accent-soft text-accent-ink flex size-10 shrink-0 items-center justify-center rounded-md [&_svg]:size-5",
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Illustrated step-by-step instructions. */
export function StepGuide({
  steps,
  layout = "list",
  doneLabel = "Got it",
  onDone,
  className,
}: StepGuideProps) {
  const [current, setCurrent] = useState(0);

  if (layout === "list") {
    return (
      <ol data-slot="step-guide" className={cn("flex flex-col gap-4", className)}>
        {steps.map((step, index) => (
          <li key={step.title} className="flex gap-3">
            <IconTile>
              {step.icon ?? <span className="text-body-strong">{index + 1}</span>}
            </IconTile>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <p className="text-body-strong text-fg">
                {step.icon ? `${index + 1}. ` : null}
                {step.title}
              </p>
              {step.body && <div className="text-small text-fg-muted">{step.body}</div>}
              {step.media && <div className={cn("pt-1", listMediaClass)}>{step.media}</div>}
            </div>
          </li>
        ))}
      </ol>
    );
  }

  const index = Math.min(current, steps.length - 1);
  const step = steps[index];
  if (!step) return null;
  const last = index === steps.length - 1;
  return (
    <div data-slot="step-guide" className={cn("flex min-h-0 flex-1 flex-col gap-4", className)}>
      <div
        aria-live="polite"
        className="flex min-h-0 flex-1 flex-col items-center gap-3 overflow-y-auto text-center *:shrink-0"
      >
        {step.media ? (
          <div className={cn("w-full", pagesMediaClass)}>{step.media}</div>
        ) : step.icon ? (
          <IconTile className="size-20 [&_svg]:size-10">{step.icon}</IconTile>
        ) : null}
        <p className="text-caption text-fg-muted">
          Step {index + 1} of {steps.length}
        </p>
        <p className="text-body-strong text-fg">{step.title}</p>
        {step.body && <div className="text-small text-fg-muted">{step.body}</div>}
      </div>
      <div className="flex shrink-0 gap-2 pb-[env(safe-area-inset-bottom)]">
        <Button className="flex-1" disabled={index === 0} onClick={() => setCurrent(index - 1)}>
          Back
        </Button>
        {(!last || onDone) && (
          <Button
            variant="primary"
            className="flex-1"
            onClick={() => (last ? onDone?.() : setCurrent(index + 1))}
          >
            {last ? doneLabel : "Next"}
          </Button>
        )}
      </div>
    </div>
  );
}
