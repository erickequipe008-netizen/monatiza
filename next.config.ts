import type { NextConfig } from "next";

// Só trava o que o site nunca usa. Scripts não são filtrados aqui: anúncios, cookies e
// Analytics carregam de muitos endereços e uma lista fechada quebraria os três.
const CSP = ["base-uri 'self'", "object-src 'none'", "frame-ancestors 'self'", "form-action 'self' https:"].join("; ");

const nextConfig: NextConfig = {
  poweredByHeader: false,

  images: {
    remotePatterns: [{ protocol: "https", hostname: "cmfuphjxdhqslhvlvesu.supabase.co", pathname: "/storage/v1/object/public/**" }],
  },

  turbopack: {
    root: __dirname,
  },

  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Content-Security-Policy", value: CSP },
        ],
      },
    ];
  },
};

export default nextConfig;
