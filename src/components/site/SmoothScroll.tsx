"use client";

import { useEffect } from "react";
import Lenis from "lenis";

/**
 * SmoothScroll — wraps the app with Lenis for buttery-smooth scrolling.
 * Only applies to the main page scroll, NOT to inner scrollable containers
 * (chat panels, admin dashboard, modals) which handle their own scroll.
 */
export default function SmoothScroll({
  children,
}: {
  children: React.ReactNode;
}) {
  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 1,
      touchMultiplier: 2,
      infinite: false,
      // Prevent Lenis from hijacking scroll inside these elements
      prevent: (node: HTMLElement) => {
        // Don't smooth-scroll inside chat panels, admin dashboard, modals, drawers
        return node.closest(
          '[data-lenis-prevent], .chat-panel, .admin-dashboard, [role="dialog"], [data-radix-dialog-content], [data-vaul-drawer]'
        ) !== null;
      },
    });

    let rafId: number;
    function raf(time: number) {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    }
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, []);

  return <>{children}</>;
}
