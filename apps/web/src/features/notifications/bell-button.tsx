"use client";

import { CountBadge } from "@mcoc/ui/badge";
import { Button } from "@mcoc/ui/button";
import { Bell } from "lucide-react";

import { NavLink } from "@/features/shell/nav-link";

import { useNoticeCounts } from "./notice-counts";

/** The way to the notifications, with how many are new. */
export function BellButton() {
  const { counts } = useNoticeCounts();
  return (
    <Button asChild size="icon" className="relative">
      <NavLink href="/notifications" title="Notifications">
        <Bell aria-hidden />
        <span className="sr-only">Notifications</span>
        <CountBadge count={counts.unread} label="new" className="absolute -top-1.5 -right-1.5" />
      </NavLink>
    </Button>
  );
}
