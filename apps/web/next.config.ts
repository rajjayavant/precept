import type { NextConfig } from "next";
import { fileURLToPath } from "node:url";

const nextConfig: NextConfig = {
  // Monorepo root, so Next doesn't guess from stray lockfiles higher up.
  // The dev badge sits over the sidebar footer; errors still show in the overlay.
  devIndicators: false,
  turbopack: { root: fileURLToPath(new URL("../..", import.meta.url)) },
};

export default nextConfig;
