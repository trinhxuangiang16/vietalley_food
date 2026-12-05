"use client";

import { useEffect } from "react";

export function UtmTracker() {
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const source = params.get("utm_source") || params.get("src");
      if (!source) return;
      const campaign = params.get("utm_campaign") || "general";
      const content = params.get("utm_content") || undefined;
      sessionStorage.setItem("vf_utm_source", source);
      sessionStorage.setItem("vf_utm_campaign", campaign);

      fetch("/api/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          utm_source: source,
          utm_campaign: campaign,
          utm_content: content,
          landing_path: window.location.pathname,
        }),
      }).catch(() => {});
    } catch {
      // ignore storage errors
    }
  }, []);

  return null;
}
