"use client";

/**
 * fetch for the admin API that understands a proxy in front of it.
 *
 * With Cloudflare Access on /api/admin/*, an expired proxy session answers
 * with the Access login page (HTML after fetch follows the redirect), not a
 * 401. Detect that and go through the front door: navigating to /admin/login
 * re-runs the proxy login, then the page's own auth check.
 */
export async function adminFetch(input: RequestInfo, init?: RequestInit) {
  const res = await fetch(input, init);
  const ct = res.headers.get("content-type") ?? "";
  if (!ct.includes("application/json")) {
    // hard navigation on purpose: a fresh document request is what makes the
    // proxy re-run its login flow; a client-side router.push would not
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/admin/login");
    throw new Error("proxy session lost");
  }
  return res;
}
