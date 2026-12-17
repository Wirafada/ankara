import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ANKARA",
  description: "Platform pemantauan dan kurasi data lingkungan",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body>
        {children}
      </body>
    </html>
  );
}