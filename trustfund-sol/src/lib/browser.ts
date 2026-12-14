/** Chrome desktop MVP: block Safari and other non-Chromium desktop browsers. */
export function isSupportedTesterBrowser(userAgent: string): {
  ok: boolean;
  reason?: string;
} {
  const ua = userAgent;
  const isMobile = /iPhone|iPad|Android|Mobile/i.test(ua);
  if (isMobile) {
    return {
      ok: false,
      reason: "Mobile browsers are not supported in the MVP. Use desktop Google Chrome.",
    };
  }

  const isSafari =
    /Safari\//i.test(ua) &&
    !/Chrome\//i.test(ua) &&
    !/Chromium\//i.test(ua) &&
    !/Edg\//i.test(ua);
  if (isSafari) {
    return {
      ok: false,
      reason:
        "Safari is not supported yet. Use Google Chrome on desktop for screen recording.",
    };
  }

  const isChrome =
    /Chrome\//i.test(ua) && !/Edg\//i.test(ua) && !/OPR\//i.test(ua);
  if (!isChrome) {
    return {
      ok: false,
      reason:
        "This MVP requires Google Chrome on desktop. Edge and Brave support is planned next.",
    };
  }

  return { ok: true };
}

export function parseChromeMajorVersion(userAgent: string): number | null {
  const match = userAgent.match(/Chrome\/(\d+)/);
  if (!match) return null;
  return Number.parseInt(match[1], 10);
}