"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import { env } from "@/lib/env";

// Clarity records sessions, so it must never load where lead names and phone
// numbers are on screen (/admin) or in the CMS (/studio). Nothing on the public
// site links into these, so arriving there is always a full page load and the
// script is never already running.
const HIDDEN = /^\/(admin|studio)(\/|$)/;

export function MicrosoftClarity() {
  const projectId = env.MICROSOFT_CLARITY_PROJECT_ID;
  const pathname = usePathname() ?? "";

  if (!projectId || HIDDEN.test(pathname)) return null;

  return (
    <Script id="microsoft-clarity" strategy="afterInteractive">
      {`
        (function(c,l,a,r,i,t,y){
          c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
          t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
          y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
        })(window, document, "clarity", "script", "${projectId}");
      `}
    </Script>
  );
}
