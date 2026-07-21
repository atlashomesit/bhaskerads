import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// No incrementalCache override: the app has no ISR routes, so the default
// in-memory behaviour is sufficient and avoids provisioning an R2 bucket.
export default {
  ...defineCloudflareConfig({}),
  // OpenNext shells out to `npm run build` by default. `build` is now the
  // Cloudflare build itself, so point this at Next directly or the two
  // recurse into each other.
  buildCommand: "next build",
};
