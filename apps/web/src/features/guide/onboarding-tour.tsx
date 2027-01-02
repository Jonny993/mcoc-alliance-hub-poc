"use client";

import { driver, type DriveStep } from "driver.js";
import "driver.js/dist/driver.css";
import { useEffect, useState } from "react";

import { forgetTourSeen, markTourSeen } from "./actions";
import { TOUR_ENDED } from "./tour-events";
import {
  linkedTours,
  tourFlag,
  tourSteps,
  type TourId,
  type TourRole,
  type TourStep,
} from "./tours";

/** The navigation that is on screen: bottom bar on phone, rail or sidebar from the tablet up. */
function visibleNav(): Element | undefined {
  return [...document.querySelectorAll('nav[aria-label="Main"]')].find(
    (nav) => nav.getClientRects().length > 0,
  );
}

/**
 * The steps of a tour for this screen, with the side of the popup that suits it. A step whose
 * target is not on the page (no war open, no season, an empty map) is not dropped: each person
 * sees a tour once, so it is shown in the middle of the screen, with the text written for that case.
 */
function steps(list: readonly TourStep[]): DriveStep[] {
  const phone = window.innerWidth < 768;
  return list.map((step): DriveStep => {
    const element =
      step.target === "nav"
        ? visibleNav()
        : [...document.querySelectorAll(step.target)].find((el) => el.getClientRects().length > 0);
    const nav = step.target === "nav";
    const text = phone ? step.body : (step.bodyWide ?? step.body);
    return {
      ...(element ? { element } : {}),
      popover: {
        title: step.title,
        description: element ? text : (step.empty ?? text),
        // The bar of a phone is at the bottom, the menu of a larger screen at the side.
        side: nav ? (phone ? "top" : "right") : (step.side ?? "bottom"),
      },
    };
  });
}

/**
 * Keeps the popup off the bottom bar of a phone. Below the highlighted element if it fits above the
 * bar, else above it, else at the top of the screen with a scroll. The arrow points nowhere then,
 * so it goes.
 */
function keepAboveBar(element: Element | undefined): void {
  const popup = document.querySelector<HTMLElement>(".driver-popover.mcoc-tour");
  if (!popup) return;
  try {
    moveAboveBar(popup, element);
  } finally {
    // Hidden until it is where it stays, so it never shows at one place and jumps to another.
    popup.dataset.placed = "1";
  }
}

function moveAboveBar(popup: HTMLElement, element: Element | undefined): void {
  const bar = visibleNav();
  if (!bar) return;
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

/** What this device remembers, per account: a tour shown, and the last request from the Guide. */
const SEEN = "mcoc-tour-seen";
const ASKED = "mcoc-tour-asked";

function remembered(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function forget(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Private mode: nothing was kept.
  }
}

function remember(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Private mode: the account's flag still holds.
  }
}

/**
 * Starts the tour of the screen it is placed in: once per account, with the steps of the role of
 * the person, and again when the address asks for it (`?tour=<number>`).
 */
export function OnboardingTour({
  tour: id,
  role,
  scope,
  start: startAtLoad,
}: {
  tour: TourId;
  role: TourRole;
  /** The account, so a phone shared by two of them keeps their tours apart. */
  scope: string;
  start: boolean;
}) {
  // Kept as it was when the page opened: marking the tour as seen re-renders the page with false,
  // which must not take the tour away.
  const [start] = useState(startAtLoad);
  useEffect(() => {
    // Asked for from the Guide (the address says so, read now: a cached page may carry old props)...
    // Each request has its own value, so the same address shown again on Back does not count twice.
    const request = new URLSearchParams(window.location.search).get("tour");
    // The device remembers it, so an address restored when the app is opened again does not count.
    const askedKey = `${ASKED}:${scope}:${id}`;
    const asked = request !== null && remembered(askedKey) !== request;
    // ...or new here, and not already shown on this device. A page kept by the browser, or one
    // the database could not answer for, still says "new": the device remembers.
    const seenKey = `${SEEN}:${scope}:${tourFlag(id, role)}`;
    const shown = remembered(seenKey) === "1";
    if (!asked && (!start || shown)) return;
    const list = steps(tourSteps(id, role));
    if (list.length === 0) return;
    let current: Element | undefined;
    let observer: MutationObserver | undefined;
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
      smoothScroll: false,
      onHighlightStarted: (element) => {
        current = element;
        // The popup stays hidden while the page scrolls and the highlight moves.
        const popup = document.querySelector<HTMLElement>(".driver-popover.mcoc-tour");
        if (!popup) return;
        delete popup.dataset.placed;
        for (const property of ["top", "bottom", "max-height"])
          popup.style.removeProperty(property);
      },
      onPopoverRender: (popover) => {
        // Driver places the popup again when the highlight settles or the page moves: put it right
        // before the screen is painted, so nothing shows at the wrong place.
        observer?.disconnect();
        observer = new MutationObserver(() => {
          observer?.disconnect();
          if (popover.wrapper.dataset.placed) moveAboveBar(popover.wrapper, current);
          observer?.observe(popover.wrapper, { attributes: true, attributeFilter: ["style"] });
        });
        observer.observe(popover.wrapper, { attributes: true, attributeFilter: ["style"] });
        // Never leaves it hidden, whatever happens to the placing below.
        window.setTimeout(() => {
          popover.wrapper.dataset.placed = "1";
        }, 1200);
      },
      onHighlighted: (element) => {
        // Driver places the popup first; this runs once it is there.
        keepAboveBar(element);
      },
      // Finished, skipped or closed by the person: it does not start again by itself. Leaving the
      // page (below) is not that.
      onDestroyStarted: () => {
        void markTourSeen(id, role);
        tour.destroy();
      },
      onDestroyed: () => {
        observer?.disconnect();
        delete document.documentElement.dataset.tour;
        window.dispatchEvent(new Event(TOUR_ENDED));
      },
    });
    // After the first paint, so the elements are in place.
    // Marked at once so nothing else opens over it while it waits to start.
    document.documentElement.dataset.tour = "on";
    // Not over a detail dialog (a champion or a relic opened by a link): it waits for the page itself
    // and does not count as seen meanwhile. Two quiet checks in a row, so a dialog still mounting
    // is not missed.
    let quiet = 0;
    const timer = window.setInterval(() => {
      quiet = document.querySelector('[role="dialog"], [role="alertdialog"]') ? 0 : quiet + 1;
      if (quiet < 2) return;
      window.clearInterval(timer);
      // Once started it counts as seen: leaving halfway (to the guide, say) and coming back must
      // not restart it. The Guide has a button to see it again. The address loses ?tour for
      // the same reason.
      void markTourSeen(id, role);
      // Asked for from the Guide: the other screens of the subject start again too.
      if (asked) {
        for (const linked of linkedTours[id] ?? []) {
          forget(`${SEEN}:${scope}:${tourFlag(linked, role)}`);
          void forgetTourSeen(linked, role);
        }
      }
      const url = new URL(window.location.href);
      url.searchParams.delete("tour");
      remember(seenKey, "1");
      if (request !== null) remember(askedKey, request);
      window.history.replaceState(window.history.state, "", url);
      tour.drive();
    }, 250);
    return () => {
      window.clearInterval(timer);
      if (tour.isActive()) tour.destroy();
      delete document.documentElement.dataset.tour;
    };
  }, [id, role, scope, start]);
  return null;
}
