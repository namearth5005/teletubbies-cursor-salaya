import type { Metadata } from "next";
import { Caveat, Geist, Geist_Mono, Inter } from "next/font/google";
import "./globals.css";

import BackgroundControls from "@/components/background-controls";
import { CardProvider } from "@/components/photo-context";
import { CardModal } from "@/components/photo-viewer";
import SiteDock from "@/components/site-dock";
import SimplexNoiseBackground from "@/components/ui/simplex-noise-background";
import { GALLERY_PHOTOS } from "@/lib/gallery-config";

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
      {/* Transparent: the shader below is the page background, on every route. */}
      <body className="min-h-full flex flex-col">
        <SimplexNoiseBackground />
        {/* One photo store and one viewer for the whole app: the galaxy and the globe
            open the same polaroid, with the same notes and favourites. */}
        <CardProvider cards={GALLERY_PHOTOS}>
          {children}
          <SiteDock />
          <CardModal />
        </CardProvider>
        <BackgroundControls />
      </body>
    </html>
  );
}
