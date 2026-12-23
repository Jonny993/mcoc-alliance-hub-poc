"use client";

import Link from "next/link";
import type { ComponentProps } from "react";

import { Button, type ButtonProps } from "@mcoc/ui/button";

import { PageLoading } from "./page-loading";

/**
 * A link that looks like a button and shows the page loader while the next view loads. For
 * actions that change the whole view (preview as player, exit player view), not for tabs.
 */
export function ButtonLink({
  children,
  variant,
  size,
  ...link
}: ComponentProps<typeof Link> & Pick<ButtonProps, "variant" | "size">) {
  return (
    <Button asChild variant={variant} size={size}>
      <Link {...link}>
        {children}
        <PageLoading />
      </Link>
    </Button>
  );
}
