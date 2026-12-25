"use client";

import { Button } from "@mcoc/ui/button";
import { Input } from "@mcoc/ui/input";
import { Copy, ExternalLink } from "lucide-react";
import { useState } from "react";

import { copyText } from "@/lib/copy-text";

import { externalBrowserUrl, type Platform } from "./browser";

/** "Open in browser" where the phone has a way to, and "Copy link" everywhere. */
export function OpenInBrowser({ platform }: { platform: Platform }) {
  const [copied, setCopied] = useState<boolean | null>(null);
  const href = window.location.href;
  const external = externalBrowserUrl(href, platform);
  return (
    <div className="flex flex-col gap-2">
      {external && (
        <Button asChild variant="primary" size="lg">
          <a href={external}>
            <ExternalLink aria-hidden /> Open in browser
          </a>
        </Button>
      )}
      <Button size="lg" onClick={async () => setCopied(await copyText(href))}>
        <Copy aria-hidden /> {copied ? "Link copied" : "Copy link"}
      </Button>
      {copied === false && (
        <Input
          readOnly
          aria-label="Link to copy"
          value={href}
          onFocus={(event) => event.target.select()}
        />
      )}
      {/* Some apps ignore the button, and a page cannot tell: the way by hand is always there. */}
      <p className="text-small text-fg-muted">
        {platform === "ios"
          ? "Nothing happens? Tap the compass or ⋯ button of this screen and choose Open in Safari, or copy the link and paste it into Safari."
          : "Nothing happens? Copy the link and paste it into your browser."}
      </p>
    </div>
  );
}
