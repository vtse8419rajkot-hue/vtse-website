"use client";

import { useEffect } from "react";

/**
 * SourceProtection: disables right-click, common devtools shortcuts,
 * and detects devtools opening. Note: this is a deterrent, not a guarantee.
 */
export default function SourceProtection() {
  useEffect(() => {
    // Disable context menu (right-click)
    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      return false;
    };

    // Block common inspect/save shortcuts
    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      // F12
      if (e.key === "F12") {
        e.preventDefault();
        return false;
      }
      // Ctrl+Shift+I / J / C  (devtools)
      if (e.ctrlKey && e.shiftKey && ["i", "j", "c"].includes(key)) {
        e.preventDefault();
        return false;
      }
      // Ctrl+U (view source), Ctrl+S (save)
      if (e.ctrlKey && ["u", "s"].includes(key)) {
        e.preventDefault();
        return false;
      }
    };

    // Devtools detection via window size delta
    let devtoolsOpen = false;
    const threshold = 170;
    const checkDevtools = () => {
      const widthDiff = window.outerWidth - window.innerWidth;
      const heightDiff = window.outerHeight - window.innerHeight;
      const open = widthDiff > threshold || heightDiff > threshold;
      if (open && !devtoolsOpen) {
        devtoolsOpen = true;
        console.clear();
        // Optionally blur — keep minimal to avoid disrupting legit users
      }
      devtoolsOpen = open;
    };
    const devtoolsInterval = setInterval(checkDevtools, 1000);

    document.addEventListener("contextmenu", onContextMenu);
    document.addEventListener("keydown", onKeyDown);

    // Clear console periodically
    const clearInterval2 = setInterval(() => {
      try {
        console.clear();
      } catch {
        /* noop */
      }
    }, 5000);

    return () => {
      document.removeEventListener("contextmenu", onContextMenu);
      document.removeEventListener("keydown", onKeyDown);
      clearInterval(devtoolsInterval);
      clearInterval(clearInterval2);
    };
  }, []);

  return null;
}
