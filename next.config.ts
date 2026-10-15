import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Ensure route handlers are compatible with serverless functions
  serverExternalPackages: ["@modelcontextprotocol/server", "bcryptjs"],
};

export default nextConfig;
