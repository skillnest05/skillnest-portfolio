import type { Metadata } from "next";
import localFont from "next/font/local";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

const plusJakarta = localFont({
  src: "../../node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2",
  weight: "200 800",
  style: "normal",
  variable: "--font-plus-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "SKILLNEST — Dheeraj Tolani | MERN Stack Developer",
  description:
    "Building fast, beautiful, and intelligent web experiences. Full-stack developer specializing in MERN, Next.js, TypeScript, and AI integrations.",
  keywords: [
    "Dheeraj Tolani",
    "SKILLNEST",
    "MERN Stack",
    "Full Stack Developer",
    "React",
    "Node.js",
    "Next.js",
    "Jaipur",
    "Rajasthan",
    "Portfolio",
  ],
  authors: [{ name: "Dheeraj Tolani" }],
  openGraph: {
    title: "SKILLNEST — Dheeraj Tolani | MERN Stack Developer",
    description:
      "Building fast, beautiful, and intelligent web experiences with modern full-stack architecture and neomorphic UI design.",
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "SKILLNEST — Dheeraj Tolani",
    description:
      "Full-stack developer building modern web experiences with MERN, Next.js, and AI.",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${plusJakarta.variable} h-full`}
    >
      <body
        suppressHydrationWarning
        className="bg-surface font-body text-on-surface antialiased relative min-h-screen"
      >
        {children}
        <Analytics />
      </body>
    </html>
  );
}
