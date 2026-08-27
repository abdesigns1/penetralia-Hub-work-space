import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "wcsckajxyieaartczlkb.supabase.co",
        pathname: "/storage/v1/object/public/space-images/**",
      },
    ],
  },
};

export default nextConfig;
