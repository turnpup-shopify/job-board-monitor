import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Local testing only: keeps the embedded Postgres out of the bundle
  serverExternalPackages: ["@electric-sql/pglite"],
};

export default nextConfig;
