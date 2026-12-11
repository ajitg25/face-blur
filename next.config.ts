import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  // Stranger chat runs in the browser, so these get inlined into the bundle.
  // Accept either name so Vercel can use SUPABASE_URL / SUPABASE_PUBLISHABLE_KEY.
  // Only ever map public values here: the publishable key is safe to expose,
  // a service-role or secret key is not.
  env: {
    NEXT_PUBLIC_SUPABASE_URL:
      process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || "",
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      process.env.SUPABASE_PUBLISHABLE_KEY ||
      "",
    // Feature flag for stranger chat: set CHAT_ENABLED=false and redeploy
    // to hide /chat (404) and every chat entry point. Unset means on.
    CHAT_ENABLED: process.env.CHAT_ENABLED ?? "",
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
