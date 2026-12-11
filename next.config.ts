import type { NextConfig } from "next";

const configuredBasePath =
  process.env.NEXT_PUBLIC_BASE_PATH?.trim() || undefined;

const nextConfig: NextConfig = {
  basePath: configuredBasePath,
  async redirects() {
    if (!configuredBasePath) {
      return [];
    }

    return [
      {
        source: "/",
        destination: configuredBasePath,
        basePath: false,
        permanent: false,
      },
    ];
  },
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    serverActions: {
      allowedOrigins: [
        "localhost:3000",
        "*.devtunnels.ms",
        "qbfhr1xm-3000.inc1.devtunnels.ms",
      ],
    },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
