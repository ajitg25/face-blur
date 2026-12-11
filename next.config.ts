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
    // Only the live production site uses the real chat rooms. Local dev,
    // local production builds and Vercel previews get their own, so tests
    // can never be matched with (or counted as) real visitors.
    CHAT_CHANNEL_PREFIX:
      process.env.VERCEL_ENV === "production" ? "maskit" : "maskit-dev",
    // "Leave a letter for the next stranger". On by default; set
    // LETTERS_ENABLED=false to turn it off. Needs the maskit_letters table
    // and SUPABASE_SECRET_KEY on the server.
    LETTERS_ENABLED: process.env.LETTERS_ENABLED ?? "",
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
