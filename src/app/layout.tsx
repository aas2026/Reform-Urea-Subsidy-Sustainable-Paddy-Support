import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "My Paddy Field",
  description: "Sustainable paddy score card demo for IADA Seberang Perak field officers.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
