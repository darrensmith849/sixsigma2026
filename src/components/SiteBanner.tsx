"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

/**
 * The closure banner Sigmafy serves for the public websites: "We are closed
 * for the festive season..." while a holiday or office closure on the Sigmafy
 * calendar runs, including any "show early" days before it. Set up in Sigmafy
 * under System settings, Announcements. Nothing shows when there is no banner
 * or the portal can't be reached.
 *
 * Pinned above the menu, as on sigmafy.co. Its height is measured into
 * --site-banner-h on <html>; the fixed header, the page and anything sticky
 * move down by that much. With no banner the variable is unset and every
 * offset falls back to 0, so the site looks exactly as it does without it.
 *
 * Read in the browser so it never changes how pages are built or cached. The
 * portal caches its answer for five minutes. A visitor can close it for the
 * rest of their visit.
 */
const SITE_BANNER_URL = "https://portal.sigmafy.co/api/v1/site-banner";

type Banner = {
  message: string;
  message_html: string;
  importance: string;
  background: string | null;
  color: string | null;
  until: string | null;
};

const DISMISSED_KEY = "site-banner-dismissed";
const HEIGHT_VARIABLE = "--site-banner-h";

export default function SiteBanner() {
  const [banner, setBanner] = useState<Banner | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Closed earlier in this visit: don't fetch it again.
    try {
      if (sessionStorage.getItem(DISMISSED_KEY)) {
        return;
      }
    } catch {}

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);

    fetch(SITE_BANNER_URL, { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { banner: Banner | null } | null) => {
        if (data?.banner?.message_html) {
          setBanner(data.banner);
        }
      })
      .catch(() => {})
      .finally(() => clearTimeout(timeout));

    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, []);

  const showing = banner !== null && !dismissed;

  // Keep --site-banner-h equal to the bar's height (it wraps to more lines on
  // a phone), and take it away when the bar goes.
  useLayoutEffect(() => {
    const root = document.documentElement;
    const element = bar.current;

    if (!showing || !element) {
      root.style.removeProperty(HEIGHT_VARIABLE);
      return;
    }

    const fit = () => root.style.setProperty(HEIGHT_VARIABLE, `${element.offsetHeight}px`);
    fit();

    const observer = new ResizeObserver(fit);
    observer.observe(element);

    return () => {
      observer.disconnect();
      root.style.removeProperty(HEIGHT_VARIABLE);
    };
  }, [showing]);

  if (!showing) {
    return null;
  }

  const dismiss = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem(DISMISSED_KEY, "1");
    } catch {}
  };

  return (
    <div
      ref={bar}
      role="status"
      data-site-banner
      className="fixed inset-x-0 top-0 z-[55] flex items-center justify-center gap-3 px-4 py-2.5 text-center text-[13.5px] font-semibold leading-snug"
      style={{ background: banner.background ?? "#0f172a", color: banner.color ?? "#ffffff" }}
    >
      <div
        className="[&_a]:[color:inherit] [&_a]:underline [&_a]:underline-offset-2 [&_p]:m-0 [&_p]:inline"
        // From Sigmafy's own announcement editor, which allows only bold, italic and links.
        dangerouslySetInnerHTML={{ __html: banner.message_html }}
      />
      <button
        type="button"
        onClick={dismiss}
        aria-label="Close this notice"
        className="shrink-0 rounded px-2 text-lg leading-none opacity-80 hover:opacity-100"
      >
        ×
      </button>
    </div>
  );
}
