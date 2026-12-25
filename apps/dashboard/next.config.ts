import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // On 2026-12-25 a production deployment served the globals.css of an earlier version, and a build without the build
    // cache corrected it. Production compiles from the source every time; previews and local builds keep the cache.
    turbopackFileSystemCacheForBuild: process.env.VERCEL_ENV !== "production",
  },
};

export default nextConfig;
