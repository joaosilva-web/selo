import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // Upload da logo pelo painel (o arquivo é limitado a 3 MB na ação).
    serverActions: { bodySizeLimit: "4mb" },
  },
};

export default nextConfig;
