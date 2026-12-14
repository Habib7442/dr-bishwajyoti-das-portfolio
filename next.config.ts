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
    // placeholder photos; remove once real photos live in /public
    remotePatterns: [new URL("https://images.unsplash.com/**")],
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
