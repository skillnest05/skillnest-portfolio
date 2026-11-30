import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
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
      <head>
        {/* Material Symbols Outlined */}
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200"
          rel="stylesheet"
        />
      </head>
      <body
        suppressHydrationWarning
        className="bg-surface font-body text-on-surface antialiased relative min-h-screen"
      >
        {children}
      </body>
    </html>
  );
}
