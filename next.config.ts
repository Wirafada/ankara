import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Disable experimental features to allow runtime='nodejs' in API routes
  // cacheComponents: true,
  // partialPrefetching: true,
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
