"use client";
import { useEffect } from "react";

export default function SourceProtection() {
  useEffect(() => {
    // Disable right-click
    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      return false;
    };
    // Disable F12, Ctrl+Shift+I, Ctrl+Shift+J, Ctrl+U, Ctrl+Shift+C
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "F12" || 
          (e.ctrlKey && e.shiftKey && (e.key === "I" || e.key === "i" || e.key === "J" || e.key === "j" || e.key === "C" || e.key === "c")) ||
          (e.ctrlKey && (e.key === "U" || e.key === "u"))) {
        e.preventDefault();
        return false;
      }
    };
    // Disable text selection on certain elements
    const onSelectStart = (e: Event) => {
      const target = e.target as HTMLElement;
      if (target.tagName !== "INPUT" && target.tagName !== "TEXTAREA" && !target.closest("input, textarea, [contenteditable]")) {
        e.preventDefault();
        return false;
      }
    };
    // Disable drag
    const onDragStart = (e: DragEvent) => {
      e.preventDefault();
      return false;
    };

    document.addEventListener("contextmenu", onContextMenu);
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("selectstart", onSelectStart);
    document.addEventListener("dragstart", onDragStart);

    return () => {
      document.removeEventListener("contextmenu", onContextMenu);
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("selectstart", onSelectStart);
      document.removeEventListener("dragstart", onDragStart);
    };
  }, []);
  return null;
}
