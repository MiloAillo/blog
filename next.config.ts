import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // sharp ships native binaries; keep it out of the server bundle
  serverExternalPackages: ["sharp"],
  /* config options here */
  allowedDevOrigins: ["192.168.1.9", "localhost", "127.0.0.1"],
  // cacheComponents (PPR) cannot return a 404 status for a slug it did not
  // prerender: drafts answered 200 with the not-found UI. Posts are written at
  // runtime, so correctness wins over the partial-prerender shell.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      {
        // the admin panel is a single-author surface; keep it out of indexes
        source: "/admin/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
