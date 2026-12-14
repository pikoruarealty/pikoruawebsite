"use client";

import { useId, useRef } from "react";
import type { FaqItem } from "@/lib/data/faq";

/**
 * The one FAQ list used on every public page.
 * - Opening a question closes the one that was open (native `name` grouping,
 *   plus a small handler for browsers without it).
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

  const handleToggle = (event: React.SyntheticEvent<HTMLDetailsElement>) => {
    const opened = event.currentTarget;
    if (!opened.open) return;
    rootRef.current?.querySelectorAll<HTMLDetailsElement>("details[open]").forEach((other) => {
      if (other !== opened) other.open = false;
    });
  };

  return (
    <div ref={rootRef} className="divide-y divide-white/[0.06] border-y border-white/[0.06]">
      {items.map((item, index) => (
        <details key={`${index}-${item.question}`} name={group} onToggle={handleToggle} className="group py-5">
          <summary className="flex items-center justify-between gap-4 cursor-pointer list-none font-sans text-sm sm:text-base text-ivory [&::-webkit-details-marker]:hidden">
            <Question className="font-sans text-sm sm:text-base font-normal text-ivory">{item.question}</Question>
            <FaqToggleIcon />
          </summary>
          <p className="mt-3 pr-8 font-sans text-sm text-ivory/60 leading-relaxed">
            {item.answer}
          </p>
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
      className="h-4 w-4 shrink-0 text-champagne-gold/80 transition-transform duration-200 group-open:rotate-45"
    >
      <path d="M8 2.5v11M2.5 8h11" />
    </svg>
  );
}
