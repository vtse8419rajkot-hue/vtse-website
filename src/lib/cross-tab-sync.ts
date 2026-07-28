// Cross-tab real-time sync via BroadcastChannel + storage event fallback

const CHANNEL_NAME = "vtse-content-sync";

let channel: BroadcastChannel | null = null;
function getChannel(): BroadcastChannel | null {
  if (typeof window === "undefined") return null;
  if (!("BroadcastChannel" in window)) return null;
  if (!channel) {
    try {
      channel = new BroadcastChannel(CHANNEL_NAME);
    } catch {
      channel = null;
    }
  }
  return channel;
}

export type SyncSection =
  | "products"
  | "categories"
  | "content"
  | "social"
  | "certificates"
  | "blogs"
  | "clients"
  | "reviews"
  | "faqs"
  | "footer-contacts"
  | "ai-training"
  | "seo"
  | "custom-sections"
  | "cart-requests";

/** Call on every admin save operation. */
export function notifyAdminUpdate(section: SyncSection) {
  if (typeof window === "undefined") return;
  const ch = getChannel();
  const payload = { type: "vtse-update", section, ts: Date.now() };
  if (ch) {
    try {
      ch.postMessage(payload);
    } catch {
      /* noop */
    }
  }
  // storage fallback
  try {
    localStorage.setItem("vtse-last-update", JSON.stringify(payload));
  } catch {
    /* noop */
  }
}

/** Listen for admin updates from other tabs; callback receives the section. */
export function subscribeToUpdates(cb: (section: SyncSection) => void): () => void {
  if (typeof window === "undefined") return () => {};
  const ch = getChannel();
  const onMsg = (e: MessageEvent) => {
    if (e.data?.type === "vtse-update" && e.data.section) {
      cb(e.data.section as SyncSection);
    }
  };
  const onStorage = (e: StorageEvent) => {
    if (e.key === "vtse-last-update" && e.newValue) {
      try {
        const payload = JSON.parse(e.newValue);
        if (payload?.type === "vtse-update" && payload.section) {
          cb(payload.section as SyncSection);
        }
      } catch {
        /* noop */
      }
    }
  };
  if (ch) ch.addEventListener("message", onMsg);
  window.addEventListener("storage", onStorage);
  return () => {
    if (ch) ch.removeEventListener("message", onMsg);
    window.removeEventListener("storage", onStorage);
  };
}
