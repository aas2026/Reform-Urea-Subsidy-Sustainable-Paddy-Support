import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sustainable Paddy Score Card · IADA Seberang Perak",
  description:
    "Capstone MVP: Reform Urea Subsidy, Sustainable Paddy Support at IADA Seberang Perak.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
