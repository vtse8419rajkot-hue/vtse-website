"use client";

import { useEffect } from "react";
import { useCart } from "@/lib/store";
import { subscribeToUpdates } from "@/lib/cross-tab-sync";
import { VTSE } from "@/lib/constants";

/**
 * NotificationService — handles:
 * 1. Browser notification permission request (on cart add)
 * 2. Cart reminder every 3 days
 * 3. Live notifications when new products are added (admin)
 * 4. AI follow-up hints
 */
export default function NotificationService() {
  const items = useCart((s) => s.items);

  // Request permission when items are added to cart
  useEffect(() => {
    if (items.length === 0) return;
    // Only request if not already granted/denied
    if (typeof Notification !== "undefined" && Notification.permission === "default") {
      // Small delay so it doesn't feel intrusive
      const t = setTimeout(() => {
        Notification.requestPermission().then((perm) => {
          if (perm === "granted") {
            // Show welcome notification
            new Notification("🛒 Cart Active - VTSE", {
              body: `You have ${items.length} item(s) in your cart. We'll remind you about them!`,
              icon: "/vtse-logo-opt.png",
              tag: "cart-welcome",
            });
            // Store permission granted time
            localStorage.setItem("vtse-notif-permission", "granted");
            localStorage.setItem("vtse-notif-granted-at", String(Date.now()));
          }
        });
      }, 1500);
      return () => clearTimeout(t);
    }
  }, [items.length]);

  // Cart reminder — check every 5 minutes, notify every 3 days
  useEffect(() => {
    if (items.length === 0) return;
    if (typeof Notification === "undefined" || Notification.permission !== "granted") return;

    const checkInterval = setInterval(() => {
      const lastNotif = localStorage.getItem("vtse-cart-last-reminder");
      const now = Date.now();
      const threeDays = 3 * 24 * 60 * 60 * 1000; // 3 days in ms

      if (!lastNotif || now - Number(lastNotif) > threeDays) {
        // Show reminder
        const n = new Notification("🛒 Don't forget your cart! - VTSE", {
          body: `You have ${items.length} machine(s) waiting in your cart. Ready to get a quote? Click to view!`,
          icon: "/vtse-logo-opt.png",
          tag: "cart-reminder",
          requireInteraction: false,
        });
        n.onclick = () => {
          window.focus();
          window.location.href = "/#products";
          n.close();
        };
        localStorage.setItem("vtse-cart-last-reminder", String(now));
      }
    }, 5 * 60 * 1000); // Check every 5 minutes

    return () => clearInterval(checkInterval);
  }, [items.length]);

  // Live notification when new products are added (via cross-tab sync)
  useEffect(() => {
    if (typeof Notification === "undefined" || Notification.permission !== "granted") return;

    const unsub = subscribeToUpdates((section) => {
      if (section === "products") {
        // Check for new products since last visit
        const lastSeen = localStorage.getItem("vtse-products-last-seen");
        const now = Date.now();

        // Only notify if more than 1 hour since last product notification
        if (!lastSeen || now - Number(lastSeen) > 60 * 60 * 1000) {
          const n = new Notification("🎉 New Machines Added! - VTSE", {
            body: "We've added new commercial kitchen machines to our catalog. Check them out!",
            icon: "/vtse-logo-opt.png",
            tag: "new-products",
          });
          n.onclick = () => {
            window.focus();
            window.location.href = "/#products";
            n.close();
          };
          localStorage.setItem("vtse-products-last-seen", String(now));
        }
      }
    });

    return unsub;
  }, []);

  // Update last-seen when user visits products section
  useEffect(() => {
    const onScroll = () => {
      const productsSection = document.getElementById("products");
      if (productsSection) {
        const rect = productsSection.getBoundingClientRect();
        if (rect.top < window.innerHeight && rect.bottom > 0) {
          localStorage.setItem("vtse-products-last-seen", String(Date.now()));
        }
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return null;
}
