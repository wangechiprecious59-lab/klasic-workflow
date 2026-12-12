import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Klasic Workflow",
  description: "Private order and production management for Klasic Uniwear",
  manifest: "/manifest.json",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "Klasic" }
};
export const viewport: Viewport = {
  themeColor: "#153f32",
  width: "device-width",
  initialScale: 1
};
export default function RootLayout({ children }: Readonly<{children: React.ReactNode}>) {
  return <html lang="en"><body>{children}</body></html>;
}
