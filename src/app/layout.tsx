import type { Metadata } from "next";
import "./globals.css";

// Replace title/description/icons with the values in research/<site>/brief.md
// ("Metadata"). Fonts come from research/<site>/fonts.css, not a font loader:
// the rebuild must use the exact files the source serves.
export const metadata: Metadata = {
  title: "Site rebuilder",
  description: "Rebuild target not captured yet.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
