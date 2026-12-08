import type { NextConfig } from "next";

const API_URL = process.env.API_URL ?? "http://localhost:4000/api";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Product photos uploaded by sellers are served by the API; expose them on the site's own origin.
  async rewrites() {
    return [{ source: "/files/:path*", destination: `${API_URL}/files/:path*` }];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
