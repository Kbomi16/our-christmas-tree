"use client";

import { useEffect } from "react";

const cacheName = "ukteu-v1";

async function warmCache() {
  if (!("caches" in window)) return;
  const cache = await caches.open(cacheName);
  const urls = new Set<string>([location.pathname]);
  for (const entry of performance.getEntriesByType("resource")) {
    urls.add(entry.name);
  }
  for (const node of document.querySelectorAll("link[href], script[src], img[src]")) {
    const value = node instanceof HTMLLinkElement ? node.href : (node as HTMLScriptElement | HTMLImageElement).src;
    if (value) urls.add(value);
  }
  await Promise.all([...urls].map(async value => {
    try {
      const url = new URL(value, location.origin);
      if (url.origin !== location.origin) return;
      if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/admin")) return;
      await cache.add(url.pathname + url.search);
    } catch {
      // The next online visit can fill anything this pass missed.
    }
  }));
}

export default function PwaRegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" })
      .then(() => navigator.serviceWorker.ready)
      .then(() => warmCache())
      .catch(() => {});
  }, []);
  return null;
}
