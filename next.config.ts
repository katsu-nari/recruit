import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      // 履歴書・職務経歴書PDF（最大10MB）を Server Action 経由でアップロードするための上限緩和
      bodySizeLimit: "12mb",
    },
  },
};

export default nextConfig;
