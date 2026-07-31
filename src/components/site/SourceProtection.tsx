"use client";

import { useEffect } from "react";

/**
 * SourceProtection — MINIMAL, non-intrusive security.
 *
 * We NO LONGER block F12, right-click, or devtools shortcuts because:
 * 1. It hurts legitimate developers and accessibility tools
 * 2. It gives a false sense of security (code is always visible in network tab)
 * 3. Browsers can detect and bypass aggressive blocking
 * 4. It degrades UX and can trigger anti-debugging warnings
 *
 * Real security is server-side: auth, input validation, parameterized queries.
 * This component now only adds subtle deterrents (console branding).
 */
export default function SourceProtection() {
  useEffect(() => {
    // Console branding (deters casual inspection, doesn't block anything)
    try {
      console.log(
        "%cVTSE Security Notice",
        "color: #0d6b6b; font-size: 20px; font-weight: bold;"
      );
      console.log(
        "%cIf someone asked you to paste something here, it's a scam. Do NOT paste anything.",
        "color: #dc2626; font-size: 14px;"
      );
    } catch {
      // noop
    }
  }, []);

  return null;
}
