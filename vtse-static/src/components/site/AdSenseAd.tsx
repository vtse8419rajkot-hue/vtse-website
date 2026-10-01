"use client";
import { useEffect } from "react";

/**
 * Google AdSense Ad Unit Component
 * 
 * Usage: <AdSenseAd slot="1234567890" format="auto" />
 * 
 * Google will automatically decide where to show ads based on this script
 * being loaded in the <head>. This component creates an ad unit container.
 * 
 * The publisher ID is: ca-pub-2096618089787953
 * Ad slots will be assigned by Google AdSense dashboard.
 */

export default function AdSenseAd({
  slot,
  format = "auto",
  responsive = true,
  className = "",
}: {
  slot?: string;
  format?: string;
  responsive?: boolean;
  className?: string;
}) {
  useEffect(() => {
    try {
      // @ts-ignore
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch (e) {
      // AdSense not loaded yet — silently ignore
    }
  }, []);

  return (
    <div className={`adsense-container ${className}`}>
      <ins
        className="adsbygoogle"
        style={{ display: "block" }}
        data-ad-client="ca-pub-2096618089787953"
        data-ad-slot={slot || ""}
        data-ad-format={format}
        data-full-width-responsive={responsive ? "true" : "false"}
      />
    </div>
  );
}
