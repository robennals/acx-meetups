import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ACX Meetups",
  description:
    "Browse Astral Codex Ten meetups everywhere on an interactive map. Find a meetup near you, bookmark the ones you like, or register your interest.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
