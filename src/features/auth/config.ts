/**
 * Prototype-only environment flags. Everything here is public build-time
 * configuration; never place secrets in NEXT_PUBLIC_* variables.
 */

export const authMode =
  process.env.NEXT_PUBLIC_AUTH_ADAPTER === "api" ? "api" : "mock";

const isDevelopment = process.env.NODE_ENV !== "production";

/**
 * The prototype access panel and recovery shortcut are review aids. They are
 * strictly development-only: a production build never renders them, even if
 * NEXT_PUBLIC_SHOW_DEMO_CREDENTIALS is set. The flag can only hide the panel
 * during development.
 */
export const showDemoCredentials =
  isDevelopment &&
  authMode === "mock" &&
  process.env.NEXT_PUBLIC_SHOW_DEMO_CREDENTIALS !== "false";
