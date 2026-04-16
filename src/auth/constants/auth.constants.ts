/**
 * Authentication-related constants
 * Centralized configuration for tokens, cookies, and security settings
 */

export const AUTH_CONSTANTS = {
  // Token expiry times (in seconds for JWT, in ms for cookies)
  ACCESS_TOKEN_EXPIRY: "15m",
  REFRESH_TOKEN_EXPIRY: "7d",
  REFRESH_TOKEN_EXPIRY_MS: 7 * 24 * 60 * 60 * 1000, // 7 days in milliseconds

  // Cookie configuration
  COOKIE_NAME: "refresh_token",
  COOKIE_PATH: "/api/v1/auth",

  // JWT payload fields
  JWT_SUBJECT_KEY: "sub",
  JWT_EMAIL_KEY: "email",
  JWT_ROLE_KEY: "role",
} as const;

type CookieSecurityConfig = {
  env: string;
  apiUrl?: string;
};

export const shouldUseSecureCookies = ({
  env,
  apiUrl,
}: CookieSecurityConfig): boolean => {
  const normalizedEnv = env.trim().toLowerCase();

  if (normalizedEnv !== "production") {
    return false;
  }

  if (!apiUrl) {
    return true;
  }

  try {
    return new URL(apiUrl).protocol === "https:";
  } catch {
    return true;
  }
};

/**
 * Get cookie options based on environment
 * @param env - Current environment (development/production)
 */
export const getCookieOptions = ({
  env,
  apiUrl,
}: CookieSecurityConfig) => ({
  httpOnly: true,
  secure: shouldUseSecureCookies({ env, apiUrl }),
  sameSite: "lax" as const,
  maxAge: AUTH_CONSTANTS.REFRESH_TOKEN_EXPIRY_MS,
  path: AUTH_CONSTANTS.COOKIE_PATH,
});
