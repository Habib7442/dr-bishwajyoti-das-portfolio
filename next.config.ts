import type { NextConfig } from "next";
import catalog from "./data/generated/catalog.json";
import extras from "./data/generated/extras.json";

// Browser protection, the same list as in the admin. No script rules: they need a nonce per request, which would end static rendering.
const securityHeaders = [
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  // old service URLs (before the split into the doctor's 11 services). A service can't use these addresses again:
  // see RETIRED_SLUGS in lib/content-schema.ts and in the admin's lib/catalog-schema.ts
  redirects() {
    return [
      { source: "/services/ear", destination: "/services/ear-diseases", permanent: true },
      { source: "/services/sinus", destination: "/services/sinus-surgery", permanent: true },
      { source: "/services/throat", destination: "/services/tonsil-surgery", permanent: true },
      { source: "/services/endoscopy", destination: "/services?type=endoscopy", permanent: true },
      // services and gallery photos hidden in the admin; temporary, because they can be shown again
      ...catalog.hiddenSlugs.map((slug) => ({ source: `/services/${slug}`, destination: "/services", permanent: false })),
      ...extras.hiddenPhotoSlugs.map((slug) => ({ source: `/gallery/${slug}`, destination: "/gallery", permanent: false })),
    ];
  },
  partialPrefetching: true,
  images: {
    remotePatterns: [
      // photos uploaded in the admin: only this project's folder on the Sanity CDN (the id is public, it is in every photo
      // address), with the exact query string scripts/pull-content.ts adds
      { protocol: "https", hostname: "cdn.sanity.io", pathname: "/images/7b8irdto/production/**", search: "?w=1200&auto=format" },
    ],
    qualities: [75, 80],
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
