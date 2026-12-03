"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";

export function AppThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      enableColorScheme
      disableTransitionOnChange
      storageKey="cba-theme"
    >
      {children}
    </NextThemesProvider>
  );
}
