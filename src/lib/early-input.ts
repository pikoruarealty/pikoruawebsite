import { useEffect, useRef } from "react";

/**
 * Keeps what a visitor does in a lead form before the page's scripts are ready.
 *
 * On a slow phone a form can be on screen for seconds before React takes it
 * over, and React then resets every field to empty. EARLY_INPUT_SCRIPT
 * (early-input-script.ts, inlined at the top of the root layout) notes typing, taps and an early Send inside
 * [data-lead-form]; useEarlyInput hands them to the form once it is live.
 */
interface EarlyInput {
  values: Record<string, string>;
  taps: HTMLElement[];
  submitted: boolean;
}

declare global {
  interface Window {
    __earlyLead?: Record<string, EarlyInput>;
  }
}

/** Call from a form whose root element has `data-lead-form={id}`. */
export function useEarlyInput(id: string, restore: (values: Record<string, string>) => void): void {
  const restoreRef = useRef(restore);
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(`[data-lead-form="${id}"]`);
    if (!root) return;
    root.setAttribute("data-ready", "");

    const early = window.__earlyLead?.[id];
    if (!early) return;
    delete window.__earlyLead![id];
    // EnquiryDock: don't open the pop-up over a form the visitor has started.
    root.setAttribute("data-engaged", "");
    if (Object.keys(early.values).length > 0) restoreRef.current(early.values);

    // One at a time, so each tap sees the state left by the one before.
    const timers = early.taps.map((el, i) => window.setTimeout(() => el.isConnected && el.click(), 60 * (i + 1)));
    if (early.submitted && root instanceof HTMLFormElement) {
      timers.push(window.setTimeout(() => root.requestSubmit?.(), 60 * (early.taps.length + 1)));
    }
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [id]);
}
