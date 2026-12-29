"use client";

import { driver, type DriveStep } from "driver.js";
import "driver.js/dist/driver.css";
import { useEffect, useState } from "react";

import { markTourSeen } from "./actions";
import { TOUR_ENDED } from "./tour-events";
import { tourSteps, type TourId, type TourRole, type TourStep } from "./tours";

/** The navigation that is on screen: bottom bar on phone, rail or sidebar from the tablet up. */
function visibleNav(): Element | undefined {
  return [...document.querySelectorAll('nav[aria-label="Main"]')].find(
    (nav) => nav.getClientRects().length > 0,
  );
}

/** The steps whose target is on screen, with the side of the popup that suits the screen. */
function steps(list: readonly TourStep[]): DriveStep[] {
  const phone = window.innerWidth < 768;
  return list.flatMap((step): DriveStep[] => {
    const element =
      step.target === "nav"
        ? visibleNav()
        : [...document.querySelectorAll(step.target)].find((el) => el.getClientRects().length > 0);
    if (!element) return [];
    const nav = step.target === "nav";
    return [
      {
        element,
        popover: {
          title: step.title,
          description: phone ? step.body : (step.bodyWide ?? step.body),
          // The bar of a phone is at the bottom, the menu of a larger screen at the side.
          side: nav ? (phone ? "top" : "right") : (step.side ?? "bottom"),
        },
      },
    ];
  });
}

/**
 * Keeps the popup off the bottom bar of a phone. Below the highlighted element if it fits above the
 * bar, else above it, else at the top of the screen with a scroll. The arrow points nowhere then,
 * so it goes.
 */
function keepAboveBar(element: Element | undefined): void {
  const bar = visibleNav();
  const popup = document.querySelector<HTMLElement>(".driver-popover.mcoc-tour");
  if (!bar || !popup) return;
  const barTop = bar.getBoundingClientRect().top;
  // A rail or sidebar is not at the bottom.
  if (barTop < window.innerHeight / 2) return;
  const limit = barTop - 8;
  popup.style.maxHeight = `${limit - 8}px`;
  popup.style.overflowY = "auto";
  const box = popup.getBoundingClientRect();
  if (box.bottom <= limit && box.top >= 8) return;
  const target = element?.getBoundingClientRect();
  const height = box.height;
  let top = 8;
  if (target && target.top - height - 12 >= 8) top = target.top - height - 12;
  else if (target && target.bottom + 12 + height <= limit) top = target.bottom + 12;
  else top = Math.max(8, limit - height);
  popup.style.top = `${top}px`;
  popup.style.bottom = "auto";
  popup.querySelector<HTMLElement>(".driver-popover-arrow")?.style.setProperty("display", "none");
}

const SHOWN = "mcoc-tour-shown";
const ASKED = "mcoc-tour-asked";

/**
 * Starts the tour of the screen it is placed in: once per account, with the steps of the role of
 * the person, and again when the address asks for it (`?tour=<number>`).
 */
export function OnboardingTour({
  tour: id,
  role,
  start: startAtLoad,
}: {
  tour: TourId;
  role: TourRole;
  start: boolean;
}) {
  // Kept as it was when the page opened: marking the tour as seen re-renders the page with false,
  // which must not take the tour away.
  const [start] = useState(startAtLoad);
  useEffect(() => {
    // Asked for from the Guide (the address says so, read now: a cached page may carry old props)...
    // Each request has its own value, so the same address shown again on Back does not count twice.
    const request = new URLSearchParams(window.location.search).get("tour");
    const asked = request !== null && window.sessionStorage.getItem(`${ASKED}:${id}`) !== request;
    // ...or new here, and not already shown in this tab. A page the browser keeps and shows again
    // on Back still says "new": the tab remembers.
    const shown = window.sessionStorage.getItem(`${SHOWN}:${id}`) === "1";
    if (!asked && (!start || shown)) return;
    const list = steps(tourSteps(id, role));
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
      onHighlighted: (element) => {
        // Driver places the popup first; this runs once it is there.
        window.setTimeout(() => keepAboveBar(element), 60);
      },
      // Finished, skipped or closed by the person: it does not start again by itself. Leaving the
      // page (below) is not that.
      onDestroyStarted: () => {
        void markTourSeen(id, role);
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
      void markTourSeen(id, role);
      const url = new URL(window.location.href);
      url.searchParams.delete("tour");
      window.sessionStorage.setItem(`${SHOWN}:${id}`, "1");
      if (request !== null) window.sessionStorage.setItem(`${ASKED}:${id}`, request);
      window.history.replaceState(window.history.state, "", url);
      tour.drive();
    }, 400);
    return () => {
      window.clearTimeout(timer);
      if (tour.isActive()) tour.destroy();
      delete document.documentElement.dataset.tour;
    };
  }, [id, role, start]);
  return null;
}
