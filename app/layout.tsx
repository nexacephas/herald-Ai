import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { AppThemeProvider } from "@/components/theme-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: "Herald AI | Church Media Workspace",
  description: "A creative workspace for your church media team.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/icon.svg",
    apple: "/icons/herald-180.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Herald AI",
  },
};

export const viewport: Viewport = {
  themeColor: "#173a32",
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <AppThemeProvider>{children}</AppThemeProvider>
      </body>
    </html>
  );
}
