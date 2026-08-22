import type { Metadata } from "next";
import { Caveat, Geist, Geist_Mono, Inter } from "next/font/google";
import "./globals.css";

import SiteDock from "@/components/site-dock";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Handwriting for the caption written on the bottom of each polaroid.
const caveat = Caveat({
  variable: "--font-caveat",
  subsets: ["latin"],
});

// Body face called for by the Violet Disco theme.
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Every version of you",
  description: "A gallery of photos, floating in space.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // `dark` is pinned on: this is a night-sky app, there is no light mode to toggle to.
    <html
      lang="en"
      className={`dark ${geistSans.variable} ${geistMono.variable} ${caveat.variable} ${inter.variable} h-full antialiased`}
    >
      {/* bg-black here too, so there is no white flash before the canvas paints. */}
      <body className="min-h-full flex flex-col bg-black">
        {children}
        <SiteDock />
      </body>
    </html>
  );
}
