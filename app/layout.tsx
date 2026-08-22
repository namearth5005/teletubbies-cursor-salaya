import type { Metadata } from "next";
import { Geist, Geist_Mono, Italianno, M_PLUS_Rounded_1c } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// The booth's two faces, straight from the design: a rounded sans for the
// chunky outlined display type, and Italianno for anything "handwritten".
const rounded = M_PLUS_Rounded_1c({
  variable: "--font-rounded",
  subsets: ["latin"],
  weight: ["400", "500", "700", "800", "900"],
  display: "swap",
});

const italianno = Italianno({
  variable: "--font-script",
  subsets: ["latin"],
  weight: "400",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Every version of you",
  description: "A gallery of photos, floating in space.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${rounded.variable} ${italianno.variable} h-full antialiased`}
    >
      {/* bg-black here too, so there is no white flash before the canvas paints. */}
      <body className="min-h-full flex flex-col bg-black">{children}</body>
    </html>
  );
}
