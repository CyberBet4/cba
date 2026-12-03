import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";

import { AppThemeProvider } from "@/components/theme/theme-provider";

import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "PayRep CBA",
    template: "%s · PayRep CBA",
  },
  description:
    "PayRep Core Banking Application — authentication for authorized internal personnel.",
  applicationName: "PayRep CBA",
  icons: {
    icon: [{ url: "/icon.png", type: "image/png", sizes: "46x46" }],
    shortcut: "/icon.png",
  },
  robots: {
    index: false,
    follow: false,
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbfcfd" },
    { media: "(prefers-color-scheme: dark)", color: "#0a111b" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning className={inter.variable}>
      <body className="min-h-svh font-sans">
        <AppThemeProvider>{children}</AppThemeProvider>
      </body>
    </html>
  );
}
