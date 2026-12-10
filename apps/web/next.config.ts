import type { NextConfig } from "next";
import { fileURLToPath } from "node:url";

const nextConfig: NextConfig = {
  // Monorepo root, so Next doesn't guess from stray lockfiles higher up.
  // The dev badge sits over the sidebar footer; errors still show in the overlay.
  devIndicators: false,
  // Served as-is: the only image is the small, pre-compressed logo, and Workers has no built-in optimizer.
  images: { unoptimized: true },
  // The tour e2e suite runs a second dev server (port 3100) beside `bun run dev`, with its own build
  // folder, and proxies the API through the same origin (the API's CORS allows port 3000 only).
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  async rewrites() {
    const api = process.env.E2E_API_PROXY;
    return api ? [{ source: "/__api/:path*", destination: `${api}/:path*` }] : [];
  },
  turbopack: { root: fileURLToPath(new URL("../..", import.meta.url)) },
};

export default nextConfig;
