import type { Metadata } from "next";
import "./globals.css";
import Providers from "@/components/providers/Providers";

export const metadata: Metadata = {
  title: "VENU — See it. Feel it. Book it.",
  description: "Immersive 3D event discovery and ticket booking platform. Experience your seat before you book it.",
  keywords: ["events", "tickets", "booking", "3D venue", "concerts", "movies", "sports", "theatre"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-bg-primary text-text-primary antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
