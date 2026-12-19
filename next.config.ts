import type { NextConfig } from "next";

// All pages read live data from SQLite on every request, so Cache Components is off
// and each page opts into dynamic rendering with `export const dynamic = "force-dynamic"`.
const nextConfig: NextConfig = {
  cacheComponents: false,
};

export default nextConfig;
