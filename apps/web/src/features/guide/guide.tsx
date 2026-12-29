"use client";

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@mcoc/ui/accordion";
import { StepGuide, type GuideStep } from "@mcoc/ui/step-guide";
import { Compass } from "lucide-react";
import type { Route } from "next";
import { useEffect, useState } from "react";

import { ButtonLink } from "@/features/shared/button-link";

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

const LAST_TOPIC_KEY = "mcoc-guide-last";

function hasTopic(topics: readonly GuideTopic[], id: string): boolean {
  return topics.some((item) => item.id === id);
}

/** The topic this device opened last, if the role still has it. */
function readLastTopic(topics: readonly GuideTopic[]): string | undefined {
  try {
    const saved = localStorage.getItem(LAST_TOPIC_KEY);
    return saved && hasTopic(topics, saved) ? saved : undefined;
  } catch {
    return undefined;
  }
}

function saveLastTopic(id: string) {
  try {
    localStorage.setItem(LAST_TOPIC_KEY, id);
  } catch {
    // Private mode: the first topic opens next time.
  }
}

/** How to use the app: one guide for everybody, with what each role can do shown to that role. */
export function Guide({
  role,
  topic,
  imageUrls,
  tourLinks,
}: {
  role: GuideRole;
  /** The part a screen asked for with its "?": opened and scrolled into view. */
  topic?: string | undefined;
  /** Address of the pictures of the tutorials, by name. */
  imageUrls: Readonly<Record<string, string>>;
  /** Where the tour of a topic starts, for the topics that have one. */
  tourLinks: Readonly<Record<string, string>>;
}) {
  const topics = guideFor(role);
  // Opened by a "?" it opens that part; otherwise where the person left off last time. Read after
  // the first render, because the server does not know what this device saved.
  const [open, setOpen] = useState<string[]>(topic && hasTopic(topics, topic) ? [topic] : []);
  useEffect(() => {
    const wanted = topic && hasTopic(topics, topic) ? topic : readLastTopic(topics);
    const start = wanted ?? topics[0]?.id;
    if (!start) return;
    if (topic && wanted) saveLastTopic(wanted);
    // After the frame, not inside the effect; then wait for the item to open before scrolling.
    const frame = requestAnimationFrame(() => {
      setOpen([start]);
      if (wanted) {
        requestAnimationFrame(() =>
          document.getElementById(`guide-${wanted}`)?.scrollIntoView({ block: "start" }),
        );
      }
    });
    // A page brought back from the browser's memory (a phone returning to the app) does not run
    // the effect again: open the saved part then too.
    const restore = (event: PageTransitionEvent) => {
      const saved = event.persisted ? readLastTopic(topics) : undefined;
      if (saved) setOpen([saved]);
    };
    window.addEventListener("pageshow", restore);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pageshow", restore);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topic]);
  return (
    <Accordion
      type="multiple"
      value={open}
      onValueChange={(next) => {
        const opened = next.find((id) => !open.includes(id));
        if (opened) saveLastTopic(opened);
        setOpen(next);
      }}
      className="flex flex-col gap-3"
    >
      {topics.map((item) => (
        <AccordionItem key={item.id} id={`guide-${item.id}`} value={item.id}>
          <AccordionTrigger
            action={
              tourLinks[item.id] && (
                <ButtonLink
                  size="sm"
                  variant="secondary"
                  href={tourLinks[item.id] as Route}
                  data-back
                  onClick={() => saveLastTopic(item.id)}
                >
                  <Compass aria-hidden /> Show me
                </ButtonLink>
              )
            }
          >
            {item.title}
          </AccordionTrigger>
          <AccordionContent>
            <StepGuide steps={stepsOf(item, imageUrls)} />
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
