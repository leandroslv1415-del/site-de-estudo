import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Stable App Router defaults shipped with Next.js 16.5.
  cacheComponents: true,
  partialPrefetching: true,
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
