"use client";

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@mcoc/ui/accordion";
import { GlobalMark } from "@mcoc/ui/global-mark";

import type { GlobalView } from "@/features/defense/types";

/** The effects a node has, and those the season's global adds to a defender that carries its tag. */
export function NodeEffects({
  node,
  effects,
  global,
  applies,
  icon,
}: {
  node: number;
  icon: string;
  effects: readonly { title: string; effect: string }[];
  global: GlobalView | undefined;
  applies: boolean;
}) {
  /** The node's own effects plus the global's card when it applies. */
  const count = effects.length + (global && applies ? 1 : 0);
  return (
    <section aria-label={`Effects of node ${node}`} className="flex flex-col gap-2">
      <h3 className="text-caption text-fg-muted font-semibold tracking-[0.08em] uppercase">
        Node effects
        {count > 0 && <span className="text-fg ml-1 tabular-nums">({count})</span>}
      </h3>
      {effects.length === 0 && !(global && applies) ? (
        <p className="text-small text-fg-muted">No effects entered for this node.</p>
      ) : (
        <Accordion type="multiple" className="flex flex-col gap-2">
          {effects.map((effect) => (
            <AccordionItem key={effect.title} value={effect.title}>
              <AccordionTrigger>{effect.title}</AccordionTrigger>
              <AccordionContent>{effect.effect}</AccordionContent>
            </AccordionItem>
          ))}
          {global && applies && (
            <AccordionItem
              value="global"
              data-global-effects
              className="border-accent-ink/50 bg-accent-soft"
            >
              <AccordionTrigger>
                <span className="flex items-center gap-2">
                  <GlobalMark src={icon} className="size-5" /> Global: {global.name}
                </span>
              </AccordionTrigger>
              <AccordionContent className="flex flex-col gap-1">
                {global.lines.map((line) => (
                  <p key={line}>{line}</p>
                ))}
              </AccordionContent>
            </AccordionItem>
          )}
        </Accordion>
      )}
    </section>
  );
}
