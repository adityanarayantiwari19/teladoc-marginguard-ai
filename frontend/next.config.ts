import type { NextConfig } from "next";

const isStaticExport = process.env.NETLIFY === "true" || process.env.NEXT_EXPORT === "true";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  ...(isStaticExport ? { output: "export" } : {}),
};

export default nextConfig;
