"use client";

import { useId, useRef } from "react";
import type { FaqItem } from "@/lib/data/faq";

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
const OPEN_MS = 420;
const CLOSE_MS = 320;

/**
 * Glides one question open or shut from wherever it is now, so a quick second
 * tap turns the movement around instead of jumping. While it closes, the
 * element stays `open` (the answer must be visible to shrink) and carries
 * `data-closing`, which the styles in globals.css treat as closed.
 */
function glide(item: HTMLDetailsElement, open: boolean) {
  const panel = item.querySelector<HTMLElement>("[data-faq-panel]");
  const text = panel?.firstElementChild;
  if (!panel || !text) return;

  const fromHeight = item.open ? panel.getBoundingClientRect().height : 0;
  const fromOpacity = item.open && panel.getAnimations().length > 0 ? Number(getComputedStyle(text).opacity) : open ? 0 : 1;
  [panel, text].forEach((element) => element.getAnimations().forEach((animation) => animation.cancel()));

  if (open) {
    item.open = true;
    delete item.dataset.closing;
  } else {
    item.dataset.closing = "";
  }

  const timing: KeyframeAnimationOptions = { duration: open ? OPEN_MS : CLOSE_MS, easing: EASE, fill: "forwards" };
  const height = panel.animate(
    [{ height: `${fromHeight}px` }, { height: `${open ? panel.scrollHeight : 0}px` }],
    timing
  );
  const fade = text.animate(
    [
      { opacity: fromOpacity, transform: `translateY(${(fromOpacity - 1) * 8}px)` },
      { opacity: open ? 1 : 0, transform: `translateY(${open ? 0 : -8}px)` },
    ],
    timing
  );
  height.onfinish = () => {
    if (!open) {
      item.open = false;
      delete item.dataset.closing;
    }
    // Back to automatic height, so the answer can re-wrap when the window changes.
    height.cancel();
    fade.cancel();
  };
}

/**
 * The one FAQ list used on every public page.
 * - Opening a question closes the one that was open; both glide. Without
 *   JavaScript, or with "reduce motion" on, it is a plain native list
 *   (`name` grouping, plus a small handler for browsers without it).
 * - The icon is the same drawn "+" everywhere; it turns into "×" when open.
 * - Answers stay in the HTML, so Google and FAQPage data still see them.
 */
export function FaqAccordion({
  items,
  questionAs = "span",
}: {
  items: readonly FaqItem[];
  /** Use "h3" where the question was a heading before. */
  questionAs?: "span" | "h3";
}) {
  const group = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const Question = questionAs;

  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    const item = event.currentTarget.parentElement;
    if (!(item instanceof HTMLDetailsElement)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    event.preventDefault();

    const opening = !item.open || item.dataset.closing !== undefined;
    if (opening) {
      rootRef.current?.querySelectorAll<HTMLDetailsElement>("details").forEach((other) => {
        // Native grouping would snap the other answer shut before it can glide.
        other.removeAttribute("name");
        if (other !== item && other.open && other.dataset.closing === undefined) glide(other, false);
      });
    }
    glide(item, opening);
  };

  // Also runs when the browser opens an answer itself (find in page).
  const handleToggle = (event: React.SyntheticEvent<HTMLDetailsElement>) => {
    const opened = event.currentTarget;
    if (!opened.open || opened.dataset.closing !== undefined) return;
    rootRef.current?.querySelectorAll<HTMLDetailsElement>("details[open]").forEach((other) => {
      if (other !== opened && other.dataset.closing === undefined) other.open = false;
    });
  };

  return (
    <div ref={rootRef} className="divide-y divide-white/[0.06] border-y border-white/[0.06]">
      {items.map((item, index) => (
        <details key={`${index}-${item.question}`} name={group} onToggle={handleToggle} className="faq-item relative">
          <summary
            onClick={handleClick}
            className="flex items-center justify-between gap-4 py-5 cursor-pointer list-none font-sans text-sm sm:text-base [&::-webkit-details-marker]:hidden"
          >
            <Question className="faq-question font-sans text-sm sm:text-base font-normal">{item.question}</Question>
            <FaqToggleIcon />
          </summary>
          <div data-faq-panel className="overflow-hidden">
            <p className="pb-6 pr-8 font-sans text-sm text-ivory/60 leading-relaxed">{item.answer}</p>
          </div>
        </details>
      ))}
    </div>
  );
}

function FaqToggleIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      aria-hidden="true"
      className="faq-icon h-4 w-4 shrink-0"
    >
      <path d="M8 2.5v11M2.5 8h11" />
    </svg>
  );
}
