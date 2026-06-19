import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["bcryptjs"],
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    domains: ["images.unsplash.com", "randomuser.me", "api.dicebear.com", "i.pravatar.cc", "xsgames.co"],
  },
  experimental: {
    optimizePackageImports: [
      "lucide-react",
      "recharts",
      "date-fns",
      "@heroicons/react",
    ],
  },
  async redirects() {
    return [
      {
        source: "/panel/workflows",
        destination: "/panel/movements",
        permanent: true,
      },
      {
        source: "/workflow/:path*",
        destination: "/movements/:path*",
        permanent: true,
      },
      {
        source: "/api/workflows/:path*",
        destination: "/api/movements/:path*",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
