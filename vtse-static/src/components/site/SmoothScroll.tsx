"use client";
import { useEffect } from "react";

export default function SmoothScroll() {
  useEffect(() => {
    let scrollTimeout: number;
    let currentY = window.scrollY;
    let targetY = window.scrollY;

    const onScroll = () => {
      targetY = window.scrollY;
      cancelAnimationFrame(scrollTimeout);
      const animate = () => {
        const diff = targetY - currentY;
        if (Math.abs(diff) < 0.5) {
          currentY = targetY;
          return;
        }
        currentY += diff * 0.12;
        window.scrollTo(0, currentY);
        scrollTimeout = requestAnimationFrame(animate);
      };
      scrollTimeout = requestAnimationFrame(animate);
    };

    window.addEventListener("wheel", onScroll, { passive: true });
    return () => {
      window.removeEventListener("wheel", onScroll);
      cancelAnimationFrame(scrollTimeout);
    };
  }, []);
  return null;
}
