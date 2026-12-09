import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Plant and root photos (up to 4, resized in the browser) go through a Server Action.
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  // The clickable prototype (public/prototype/index.html) at a short address.
  async rewrites() {
    return [{ source: "/prototype", destination: "/prototype/index.html" }];
  },
};

export default nextConfig;
