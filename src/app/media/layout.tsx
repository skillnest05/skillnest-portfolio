import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Media Vault — SKILLNEST",
  robots: {
    index: false,
    follow: false,
  },
};

export default function MediaLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
