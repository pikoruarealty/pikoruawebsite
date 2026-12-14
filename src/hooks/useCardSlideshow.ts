"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Photo rotation for property cards, shared by every card on the page.
 *
 * - One clock for the whole page: every card on screen changes photo at the
 *   same moment (every 3 s).
 * - A card that comes into view starts at photo 1; a card that leaves the
 *   screen goes back to photo 1, so scrolling back to it starts again from 1.
 * - A card that just came into view keeps photo 1 for at least ~1.5 s before
 *   its first change, so it never flips the instant it appears.
 * - Hovering a card (or using its arrows) pauses only that card; it rejoins
 *   the shared clock as soon as the mouse leaves.
 * - Cards with fewer photos loop back to photo 1 on their own.
 */

export const CARD_SLIDE_MS = 3000;
const MIN_FIRST_PHOTO_MS = 1500;

type Tick = () => void;
const subscribers = new Set<Tick>();
let clock: number | null = null;

function subscribe(tick: Tick): () => void {
  subscribers.add(tick);
  if (clock === null) {
    clock = window.setInterval(() => {
      if (document.hidden) return;
      subscribers.forEach((fn) => fn());
    }, CARD_SLIDE_MS);
  }
  return () => {
    subscribers.delete(tick);
    if (subscribers.size === 0 && clock !== null) {
      window.clearInterval(clock);
      clock = null;
    }
  };
}

export function useCardSlideshow<T extends Element = HTMLDivElement>(count: number) {
  // Callback ref (state, not useRef) so the observer also follows elements
  // that mount later, and render code never reads a ref.
  const [element, setElement] = useState<T | null>(null);
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [visible, setVisible] = useState(false);
  const pausedRef = useRef(false);
  const shownAtRef = useRef(0);
  const countRef = useRef(count);

  useEffect(() => {
    countRef.current = count;
  }, [count]);

  // Back to photo 1 whenever the card leaves the screen.
  useEffect(() => {
    if (!element) return;
    if (typeof IntersectionObserver === "undefined") {
      shownAtRef.current = Date.now();
      const id = window.setTimeout(() => setVisible(true), 0);
      return () => window.clearTimeout(id);
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        shownAtRef.current = Date.now();
        setVisible(true);
      } else {
        setVisible(false);
        setDirection(1);
        setIndex(0);
      }
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [element]);

  // Follow the shared clock while on screen.
  useEffect(() => {
    if (!visible || count <= 1) return;
    return subscribe(() => {
      if (pausedRef.current) return;
      if (Date.now() - shownAtRef.current < MIN_FIRST_PHOTO_MS) return;
      setDirection(1);
      setIndex((i) => (i + 1) % countRef.current);
    });
  }, [visible, count]);

  const goTo = useCallback((target: number, dir: number) => {
    const total = countRef.current;
    if (total <= 1) return;
    setDirection(dir);
    setIndex(((target % total) + total) % total);
  }, []);

  const next = useCallback(() => {
    setDirection(1);
    setIndex((i) => (i + 1) % Math.max(countRef.current, 1));
  }, []);

  const prev = useCallback(() => {
    setDirection(-1);
    setIndex((i) => (i - 1 + Math.max(countRef.current, 1)) % Math.max(countRef.current, 1));
  }, []);

  const setPaused = useCallback((paused: boolean) => {
    pausedRef.current = paused;
  }, []);

  /** Start again from photo 1 (e.g. when a spotlight switches to another home). */
  const reset = useCallback(() => {
    shownAtRef.current = Date.now();
    setIndex(0);
  }, []);

  return { attach: setElement, index: count > 0 ? Math.min(index, count - 1) : 0, direction, goTo, next, prev, setPaused, reset };
}
