import { useId, type ComponentProps, type ReactNode } from "react";

import { cn } from "../lib/cn";

export interface CardProps extends Omit<ComponentProps<"section">, "title"> {
  /** Uppercase section title in the heading face. */
  title?: ReactNode;
}

/** Panel that groups one topic. Don't nest cards. */
export function Card({ title, className, children, ...props }: CardProps) {
  const titleId = useId();
  return (
    <section
      data-slot="card"
      aria-labelledby={title != null ? titleId : undefined}
      className={cn(
        "border-line bg-surface text-fg rounded-card flex flex-col gap-3 border p-4",
        className,
      )}
      {...props}
    >
      {title != null && (
        <h2 id={titleId} data-slot="card-title" className="heading text-section-label text-fg">
          {title}
        </h2>
      )}
      {children}
    </section>
  );
}
