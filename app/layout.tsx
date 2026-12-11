import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { GoogleAnalytics } from "@next/third-parties/google";
import { Analytics } from "@vercel/analytics/next";
import { SitePresence } from "@/components/chat/OnlineBadge";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import "./globals.css";
import { SITE_URL } from "@/lib/site";

const gaMeasurementId =
  process.env.GA_MEASUREMENT_ID?.trim() ||
  process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim() ||
  "";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});


const SITE_TITLE = "Maskit: Free Private Face Blur & Emoji Masking in Browser";
const SITE_DESCRIPTION =
  "Blur, pixelate, or cover faces with emojis in photos and videos, 100% locally in your browser. Free on-device face detection with zero server uploads and EXIF stripping.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_TITLE,
    template: "%s · Maskit",
  },
  description: SITE_DESCRIPTION,
  applicationName: "Maskit",
  keywords: [
    "Maskit",
    "maskit.space",
    "blur faces in photo",
    "blur faces in video",
    "face anonymizer",
    "image anonymization",
    "emoji face cover",
    "pixelate faces online",
    "privacy photo editor",
    "no upload face blur",
    "on-device face detection",
  ],
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "Maskit",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    // A plain static file (no "?hash" query, real .png extension) so every
    // link-preview scraper can fetch it, not just the big social networks.
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        type: "image/png",
        alt: "Maskit | Mask anything. Share confidently.",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: ["/og-image.png"],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased scroll-smooth`}
    >
      <body className="min-h-full flex flex-col font-sans bg-background text-foreground selection:bg-primary/15 selection:text-primary">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <TooltipProvider delay={250}>
            {children}
            <Toaster position="bottom-right" richColors />
          </TooltipProvider>
        </ThemeProvider>
        <Analytics />
        <SitePresence />
      </body>
      {gaMeasurementId ? <GoogleAnalytics gaId={gaMeasurementId} /> : null}
    </html>
  );
}
