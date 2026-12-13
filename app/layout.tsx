import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Nitya Sahachar · Alert Mockups",
  description: "Phone call and notification mockups for the Nitya Sahachar elderly-care alert flow",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
