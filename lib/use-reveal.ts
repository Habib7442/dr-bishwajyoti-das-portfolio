"use client";

import { useEffect, useState, type RefObject } from "react";
import { MotionGlobalConfig, useInView } from "motion/react";
import { REVEAL_FALLBACK_MS, VIEWPORT } from "@/lib/motion";

/* ── Page-wide 2.5s safety net ────────────────────────────────
 * One timer for the whole page, measured from page load (performance.now() = ms since navigation
 * start), run when the browser is idle so it doesn't land in the middle of hydration. When it fires,
 * elements that are on screen or already scrolled past but still hidden are revealed INSTANTLY (no
 * duration, no delay). Elements further down are left alone: they keep the normal scroll trigger
 * below, so this doesn't re-render every section at once (main-thread blocking time, see
 * prompts/js-blocking-time.md). Animations already running are not touched.
 */
type Entry = { ref: RefObject<Element | null>; reveal: () => void };
const entries = new Set<Entry>();
let fallbackFired = false;
let fallbackScheduled = false;

function fireFallback() {
  fallbackFired = true;
  if (!entries.size) return;
  // one frame for all position reads: a single layout, no read/write interleaving
  requestAnimationFrame(() => {
    const fold = window.innerHeight;
    const due = [...entries].filter((e) => {
      const el = e.ref.current;
      return !el || el.getBoundingClientRect().top < fold;
    });
    entries.clear();
    if (!due.length) return;
    const root = document.documentElement;
    MotionGlobalConfig.instantAnimations = true; // motion: jump to final values, skip delays
    root.dataset.revealInstant = ""; // CSS: no transitions (see globals.css)
    due.forEach((e) => e.reveal());
    // long enough for React to re-render and motion to start (and finish) the snapped animations
    window.setTimeout(() => {
      MotionGlobalConfig.instantAnimations = false;
      delete root.dataset.revealInstant;
    }, 300);
  });
}

function scheduleFallback() {
  if (fallbackScheduled) return;
  fallbackScheduled = true;
  window.setTimeout(
    () => {
      if ("requestIdleCallback" in window) window.requestIdleCallback(fireFallback, { timeout: 1000 });
      else fireFallback(); // Safari: no requestIdleCallback
    },
    Math.max(0, REVEAL_FALLBACK_MS - performance.now()),
  );
}

/** After the safety net has run (e.g. on later client navigations), only the scroll trigger applies. */
function onFallback(entry: Entry) {
  if (fallbackFired) return () => {};
  entries.add(entry);
  scheduleFallback();
  return () => {
    entries.delete(entry);
  };
}

/**
 * Scroll-reveal trigger that can't get stuck at opacity 0.
 *
 * `whileInView` alone misses elements that a fast scroll or an anchor jump carries past the
 * viewport between two IntersectionObserver checks, and elements that start with zero visible
 * area (clip-path inset(100%), scaleX 0). This returns true (once) when ANY of:
 *  - IntersectionObserver sees `VIEWPORT.amount` (10%) of the element,
 *  - the element's top edge is above 90% of the viewport height, i.e. it has been reached or
 *    passed (checked on mount, scroll and resize),
 *  - the page-wide safety net runs REVEAL_FALLBACK_MS (2.5s) after page load and the element is on
 *    screen or above it (instant reveal).
 */
export function useReveal(ref: RefObject<Element | null>) {
  const inView = useInView(ref, VIEWPORT);
  const [reached, setReached] = useState(false);

  useEffect(() => {
    if (reached || inView) return;
    let frame = 0;
    const check = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const el = ref.current;
        if (el && el.getBoundingClientRect().top < window.innerHeight * 0.9) setReached(true);
      });
    };
    check();
    const stopFallback = onFallback({ ref, reveal: () => setReached(true) });
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => {
      cancelAnimationFrame(frame);
      stopFallback();
      window.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
    };
  }, [reached, inView, ref]);

  return inView || reached;
}
