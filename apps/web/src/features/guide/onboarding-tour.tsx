"use client";

import { driver, type DriveStep } from "driver.js";
import "driver.js/dist/driver.css";
import { useEffect } from "react";

import { markOnboardingTourSeen } from "./actions";
import { TOUR_ENDED } from "./tour-events";

/** The navigation that is on screen: bottom bar on phone, rail or sidebar from the tablet up. */
function visibleNav(): Element | undefined {
  return [...document.querySelectorAll('nav[aria-label="Main"]')].find(
    (nav) => nav.getClientRects().length > 0,
  );
}

function steps(canEdit: boolean): DriveStep[] {
  const nav = visibleNav();
  const phone = window.innerWidth < 768;
  const list: DriveStep[] = [];
  if (nav) {
    list.push({
      element: nav,
      popover: {
        title: "Everything is here",
        description: phone
          ? "Roster, Defense, War and Settings are in the bar at the bottom. The rest is under More."
          : "Roster, Defense, War and the rest are in the menu on the side.",
        side: phone ? "top" : "right",
      },
    });
  }
  if (canEdit && document.querySelector('[data-tour="roster-add"]')) {
    list.push({
      element: '[data-tour="roster-add"]',
      popover: {
        title: "Start with your roster",
        description:
          "Tap here, then Import Battlegrounds Deck screenshots. Your officers plan the war with it.",
        side: "bottom",
      },
    });
  }
  if (document.querySelector('[data-tour="help"]')) {
    list.push({
      element: '[data-tour="help"]',
      popover: {
        title: "Stuck? Tap the ?",
        description:
          "Every screen has one. It opens the guide at the right place, and the arrow at the top brings you back.",
        side: "bottom",
      },
    });
  }
  return list;
}

/** Starts the first-run tour on the page it is placed in, once per account (or when asked). */
export function OnboardingTour({ canEdit, start }: { canEdit: boolean; start: boolean }) {
  useEffect(() => {
    if (!start) return;
    const list = steps(canEdit);
    if (list.length === 0) return;
    const tour = driver({
      showProgress: true,
      allowClose: true,
      overlayOpacity: 0.7,
      stagePadding: 6,
      popoverClass: "mcoc-tour",
      nextBtnText: "Next",
      prevBtnText: "Back",
      doneBtnText: "Got it",
      steps: list,
      // Finished, skipped or closed by the person: it does not start again by itself. Leaving the
      // page (below) is not that.
      onDestroyStarted: () => {
        void markOnboardingTourSeen();
        tour.destroy();
      },
      onDestroyed: () => {
        delete document.documentElement.dataset.tour;
        window.dispatchEvent(new Event(TOUR_ENDED));
      },
    });
    // After the first paint, so the elements are in place.
    // Marked at once so nothing else opens over it while it waits to start.
    document.documentElement.dataset.tour = "on";
    const timer = window.setTimeout(() => tour.drive(), 400);
    return () => {
      window.clearTimeout(timer);
      if (tour.isActive()) tour.destroy();
      delete document.documentElement.dataset.tour;
    };
  }, [canEdit, start]);
  return null;
}
