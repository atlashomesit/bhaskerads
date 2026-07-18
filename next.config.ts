import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Allow tunnel hosts to load Next.js dev assets / HMR / client fetches.
  // Without this, ngrok & Cloudflare Tunnel get 403 on /_next/* and the UI
  // appears stuck (market never goes live, buttons look dead).
  allowedDevOrigins: [
    "*.ngrok-free.app",
    "*.ngrok.io",
    "*.trycloudflare.com",
  ],
};

export default nextConfig;
