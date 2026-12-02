import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "FaceBlur — Blur faces. Protect privacy.",
  description:
    "Automatically detect and blur faces in your photos directly in your browser. Choose exactly who stays visible. No uploads. No accounts. Completely private.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased scroll-smooth`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground selection:bg-primary/10 selection:text-primary">
        <TooltipProvider delay={250}>
          {children}
          <Toaster theme="light" position="bottom-right" richColors />
        </TooltipProvider>
      </body>
    </html>
  );
}
