"use client";

import Link, { useLinkStatus } from "next/link";
import type { ComponentProps } from "react";

import { Button, type ButtonProps } from "@mcoc/ui/button";
import { Loader } from "@mcoc/ui/loader";

import { appLoaderVariant } from "@/lib/brand";

/** Inside a link: the page loader while the page behind that link is loading. */
function PageLoading() {
  const { pending } = useLinkStatus();
  return pending ? (
    <Loader variant={appLoaderVariant} size={120} fullscreen className="bg-bg/80" />
  ) : null;
}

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
