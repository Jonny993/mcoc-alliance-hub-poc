"use client";

import { driver, type DriveStep } from "driver.js";
import "driver.js/dist/driver.css";
import { useEffect, useState } from "react";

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

const SHOWN = "mcoc-tour-shown";
const ASKED = "mcoc-tour-asked";

/** Starts the first-run tour on the page it is placed in, once per account (or when asked). */
export function OnboardingTour({
  canEdit,
  start: startAtLoad,
}: {
  canEdit: boolean;
  start: boolean;
}) {
  // Kept as it was when the page opened: marking the tour as seen re-renders the page with false,
  // which must not take the tour away.
  const [start] = useState(startAtLoad);
  useEffect(() => {
    // Asked for from the Guide (the address says so, read now: a cached page may carry old props)...
    // Each request has its own value, so the same address shown again on Back does not count twice.
    const request = new URLSearchParams(window.location.search).get("tour");
    const asked = request !== null && window.sessionStorage.getItem(ASKED) !== request;
    // ...or new here, and not already shown in this tab. A page the browser keeps and shows again
    // on Back still says "new": the tab remembers.
    const shown = window.sessionStorage.getItem(SHOWN) === "1";
    if (!asked && (!start || shown)) return;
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
    const timer = window.setTimeout(() => {
      // Once started it counts as seen: leaving halfway (to the guide, say) and coming back must
      // not restart it. The Guide has a button to see it again. The address loses ?tour for
      // the same reason.
      void markOnboardingTourSeen();
      const url = new URL(window.location.href);
      url.searchParams.delete("tour");
      window.sessionStorage.setItem(SHOWN, "1");
      if (request !== null) window.sessionStorage.setItem(ASKED, request);
      window.history.replaceState(window.history.state, "", url);
      tour.drive();
    }, 400);
    return () => {
      window.clearTimeout(timer);
      if (tour.isActive()) tour.destroy();
      delete document.documentElement.dataset.tour;
    };
  }, [canEdit, start]);
  return null;
}
