import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";

/**
 * Scrolls to `#hash` targets (sidebar section links such as `/content/cms/seo#redirects`)
 * once the page content has rendered. Pass `ready=false` while the page is still loading.
 */
export function useHashScroll(ready = true) {
  const { hash, key } = useLocation();
  const handledKey = useRef<string | null>(null);

  useEffect(() => {
    if (!ready || !hash || handledKey.current === key) return;
    const id = decodeURIComponent(hash.slice(1));
    let frame = 0;
    let attempts = 0;
    const tick = () => {
      const el = document.getElementById(id);
      if (el) {
        handledKey.current = key;
        if (typeof el.scrollIntoView === "function") el.scrollIntoView({ block: "start" });
        return;
      }
      attempts += 1;
      if (attempts < 30) frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [ready, hash, key]);
}
