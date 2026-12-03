import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Next.js 16 blocks its dev scripts and hot reload for any address other than
  // localhost. Allow the usual tunnel hosts so the board loads through them.
  allowedDevOrigins: ["*.trycloudflare.com", "*.ngrok-free.app", "*.ngrok-free.dev", "*.ngrok.app", "*.ngrok.io", "*.loca.lt"],
};

export default nextConfig;
