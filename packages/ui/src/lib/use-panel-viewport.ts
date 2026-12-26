"use client";

import { useEffect, useLayoutEffect, useState } from "react";

/** Shorter than any on-screen keyboard, taller than the few pixels iOS leaves behind after one. */
const KEYBOARD_MIN_HEIGHT = 120;
/** Longest wait for the keyboard to go before the page is released anyway. */
const KEYBOARD_CLOSE_LIMIT = 700;

function keyboardIsOpen(): boolean {
  const viewport = window.visualViewport;
  if (!viewport) return false;
  // The larger of the two: some iOS versions shrink `innerHeight` together with the visual viewport.
  const full = Math.max(window.innerHeight, document.documentElement.clientHeight);
  return full - viewport.height > KEYBOARD_MIN_HEIGHT;
}

/**
 * The part of the page left visible by the on-screen keyboard, or undefined without a keyboard. On
 * iPhone the keyboard shrinks the visual viewport and iOS scrolls it, so a fixed panel sized to the
 * layout viewport ends up partly off screen. Without a keyboard the numbers are ignored: iOS 26
 * keeps a wrong offset and height after closing one (WebKit bug 300523), and the next panel would
 * open out of place.
 */
export function useVisibleArea(): { top: number; height: number } | undefined {
  const [area, setArea] = useState<{ top: number; height: number }>();
  useLayoutEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const update = () =>
      setArea(keyboardIsOpen() ? { top: viewport.offsetTop, height: viewport.height } : undefined);
    update();
    viewport.addEventListener("resize", update);
    viewport.addEventListener("scroll", update);
    return () => {
      viewport.removeEventListener("resize", update);
      viewport.removeEventListener("scroll", update);
    };
  }, []);
  return area;
}

/**
 * The keyboard has just taken its room (`height` changed): keeps the focused field of the panel or
 * dialog in sight, a champion search with room for its results.
 */
export function useKeepFieldInView(height: number | undefined) {
  useEffect(() => {
    const field = document.activeElement;
    if (height === undefined || !field?.matches("input, textarea")) return;
    if (!field.closest("[role=dialog]")) return;
    const search = field.closest("[data-slot=champion-search]");
    if (search) search.scrollIntoView({ block: "start" });
    else field.scrollIntoView({ block: "nearest" });
  }, [height]);
}

/** The frozen page, shared by all panels: one that opens while the last one closes takes it over. */
let release: (() => void) | undefined;
let cancelWait: (() => void) | undefined;

function freezePage() {
  cancelWait?.();
  if (release) return;
  const { body } = document;
  const { scrollY } = window;
  const { pathname } = window.location;
  const frozen = { position: "fixed", top: `-${scrollY}px`, width: "100%", overflow: "hidden" };
  const before = Object.fromEntries(
    Object.keys(frozen).map((name) => [name, body.style.getPropertyValue(name)]),
  );
  // "important" because the scroll lock of the dialog sets `position: relative !important`.
  for (const [name, value] of Object.entries(frozen)) {
    body.style.setProperty(name, value, "important");
  }
  release = () => {
    release = undefined;
    for (const [name, value] of Object.entries(before)) {
      if (value) body.style.setProperty(name, value);
      else body.style.removeProperty(name);
    }
    // Another page has its own scroll position.
    if (window.location.pathname !== pathname) return;
    window.scrollTo({ left: 0, top: scrollY, behavior: "instant" });
  };
}

/**
 * Releases the page once the keyboard has gone. Scrolling the page back while iOS is still closing
 * the keyboard leaves the visual viewport shifted, and every panel opened later jumps.
 */
function releasePage() {
  const viewport = window.visualViewport;
  if (!viewport || !keyboardIsOpen()) {
    release?.();
    return;
  }
  // The field is about to leave the page: let go of it first, so the keyboard closes normally.
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  const stop = () => {
    cancelWait = undefined;
    window.clearTimeout(timer);
    viewport.removeEventListener("resize", check);
  };
  const finish = () => {
    stop();
    release?.();
  };
  const check = () => {
    if (!keyboardIsOpen()) finish();
  };
  const timer = window.setTimeout(finish, KEYBOARD_CLOSE_LIMIT);
  viewport.addEventListener("resize", check);
  cancelWait = stop;
}

/**
 * Freezes the page behind the panel. Radix blocks wheel scrolling, but on iOS a drag on a part of
 * the panel that does not scroll still moves the page under it, especially with the keyboard open.
 *
 * Returns true once the page is frozen. Render the panel only then: freezing a scrolled page moves
 * it, and if a field takes the focus first, the iPhone keyboard opens during that move and the
 * panel jumps.
 */
export function useFrozenPage(): boolean {
  const [frozen, setFrozen] = useState(false);
  // Before paint and still inside the tap, so iOS lets the field that is focused open the keyboard.
  useLayoutEffect(() => {
    freezePage();
    setFrozen(true);
    return releasePage;
  }, []);
  return frozen;
}
