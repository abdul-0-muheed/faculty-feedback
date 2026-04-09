import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Allow mobile devices on the local LAN to access the dev server.
  // Without this, Next.js blocks cross-origin requests from 192.168.x.x,
  // causing pages to freeze on the loading screen on mobile browsers.
  allowedDevOrigins: [
    "192.168.1.5",
    "192.168.1.*",
    "192.168.*.*",
  ],
};

export default nextConfig;
