import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  // old service URLs (before the split into the doctor's 11 services)
  redirects() {
    return [
      { source: "/services/ear", destination: "/services/ear-diseases", permanent: true },
      { source: "/services/sinus", destination: "/services/sinus-surgery", permanent: true },
      { source: "/services/throat", destination: "/services/tonsil-surgery", permanent: true },
      { source: "/services/endoscopy", destination: "/services?type=endoscopy", permanent: true },
    ];
  },
  partialPrefetching: true,
  images: {
    remotePatterns: [
      // placeholder photos; remove once real photos live in /public
      new URL("https://images.unsplash.com/**"),
      // photos uploaded in the admin (Sanity CDN); the exact query string scripts/pull-content.ts adds
      { protocol: "https", hostname: "cdn.sanity.io", pathname: "/images/**", search: "?w=1200&auto=format" },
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
