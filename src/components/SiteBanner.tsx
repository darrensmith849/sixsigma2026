"use client";

import { useEffect, useState } from "react";

/**
 * The closure banner Sigmafy serves for the public websites: "We are closed
 * for the festive season..." while a holiday or office closure on the Sigmafy
 * calendar runs, including any "show early" days before it. Set up in Sigmafy
 * under System settings, Announcements. Nothing shows when there is no banner
 * or the portal can't be reached.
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

export default function SiteBanner() {
  const [banner, setBanner] = useState<Banner | null>(null);
  const [dismissed, setDismissed] = useState(false);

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

  if (!banner || dismissed) {
    return null;
  }

  const dismiss = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem(DISMISSED_KEY, "1");
    } catch {}
  };

  // Pinned to the bottom of the screen, so it never sits under the fixed header.
  return (
    <div
      role="status"
      data-site-banner
      className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-center gap-3 px-4 py-3 text-center text-sm font-semibold shadow-[0_-4px_16px_rgba(0,0,0,0.15)]"
      style={{ background: banner.background ?? "#0f172a", color: banner.color ?? "#ffffff" }}
    >
      <div
        className="[&_a]:underline [&_a]:underline-offset-2 [&_p]:m-0 [&_p]:inline"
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
