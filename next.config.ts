import type { NextConfig } from "next";

// Static export: `npm run build` writes plain HTML/CSS/JS to out/, which any
// static host (Vercel, Render static site, S3, Netlify) can serve as-is.
const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  trailingSlash: true,
  // The dev-mode badge would show up in every compare screenshot.
  devIndicators: false,
};

export default nextConfig;
