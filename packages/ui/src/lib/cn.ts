import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/** tailwind-merge that knows the design system's custom font sizes, so they don't clash with text colours. */
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [
        {
          text: [
            "page-title",
            "stat",
            "initials",
            "section-label",
            "title",
            "section-title",
            "card-heading",
            "body",
            "body-strong",
            "control",
            "small",
            "caption",
            "tag",
            "overline",
            "micro",
          ],
        },
      ],
    },
  },
});

/** Joins class names and resolves conflicting Tailwind utilities (shadcn/ui convention). */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
