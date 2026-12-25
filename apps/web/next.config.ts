import type { NextConfig } from "next";
import { API_URL } from "./src/lib/api";

const contentSecurityPolicy = [
  "default-src 'self'",
  // Next.js puts scripts inside its pages, and a page that is built once cannot carry a nonce.
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' https://avatars.githubusercontent.com",
  `connect-src 'self' ${new URL(API_URL).origin}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  // The shared package ships TypeScript source.
  transpilePackages: ["@commate/shared"],
  poweredByHeader: false,
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        // The dev server needs more than this allows.
        ...(process.env.NODE_ENV === "production"
          ? [{ key: "Content-Security-Policy", value: contentSecurityPolicy }]
          : []),
      ],
    },
  ],
  // `next dev` would otherwise write an AGENTS.md into the repository.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
