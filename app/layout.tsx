import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Video di Taman",
  description: "Buat video animasi taman dan rekam sebagai WebM",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
