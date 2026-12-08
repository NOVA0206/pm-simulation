import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // The user's home folder is itself a project root; keep Next.js inside this one.
  outputFileTracingRoot: __dirname,
  webpack(config, { dev }) {
    // OneDrive sync on Windows locks webpack's pack files in `.next/cache`, causing
    // ENOENT / missing chunk errors during `next dev`. Keep the dev cache in memory.
    if (dev) {
      config.cache = { type: "memory" };
    }
    return config;
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "same-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
