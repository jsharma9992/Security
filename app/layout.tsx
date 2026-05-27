import type { Metadata } from "next";
import "./globals.css";
import Providers from "./providers";

export const metadata: Metadata = {
  title: "Security Platform — Security, Redefined",
  description: "Your comprehensive cybersecurity platform for vulnerability scanning, subdomain discovery, and technology detection.",
  keywords: "cybersecurity, vulnerability scanner, subdomain scanner, technology detector",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased bg-white text-slate-900 relative">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
