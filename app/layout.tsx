'use client';

import { Space_Grotesk, IBM_Plex_Sans } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/lib/auth-context";
import { ToastProvider } from "@/lib/toast-context";
import { ToastContainer } from "@/components/ToastContainer";
import SiteExperience from "@/components/SiteExperience";

const headingFont = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-heading",
  display: "swap",
});

const bodyFont = IBM_Plex_Sans({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${headingFont.variable} ${bodyFont.variable}`}>
      <head>
        <title>SpinTradeHub - B2B Industrial Trading Platform</title>
        <meta name="description" content="SpinTradeHub - Bearings, Grease, Oil, V-Belts and Industrial Products B2B Marketplace" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content="#0056D2" />
        <link rel="manifest" href="/manifest.webmanifest" />
        <link rel="icon" href="/logo.png" type="image/png" />
        <link rel="apple-touch-icon" href="/logo.png" />
        <meta property="og:title" content="SpinTradeHub" />
        <meta property="og:description" content="B2B Industrial Trading Platform" />
        <meta property="og:image" content="/logo.png" />
      </head>
      <body>
        <ToastProvider>
          <AuthProvider>
            {children}
            <ToastContainer />
            <SiteExperience />
          </AuthProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
