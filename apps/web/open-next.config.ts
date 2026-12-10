// OpenNext build settings for Cloudflare. Pages fetch live data (cache: 'no-store'); the only
// prerendered routes are the social images, served read-only from the static assets (no R2 bucket).
import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

export default defineCloudflareConfig({
  incrementalCache: staticAssetsIncrementalCache,
  enableCacheInterception: true,
});
