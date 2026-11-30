import path from "path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  eslint: { ignoreDuringBuilds: true },
  // A lockfile in the user home was making Next treat that folder as the app root.
  outputFileTracingRoot: path.join(process.cwd()),
};

export default nextConfig;
