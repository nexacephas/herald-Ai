"use client";

import type { ReactNode } from "react";
import { ThemeProvider } from "next-themes";

export function AppThemeProvider({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="light"
      disableTransitionOnChange
      enableSystem={false}
      storageKey="herald-ai-theme"
    >
      {children}
    </ThemeProvider>
  );
}
