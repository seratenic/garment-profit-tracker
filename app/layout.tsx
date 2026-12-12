import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Garment Profit Tracker",
  description: "Supplier deliveries, payments and expected profit",
  applicationName: "Garment Profit Tracker",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Garment Tracker",
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#101c35",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
