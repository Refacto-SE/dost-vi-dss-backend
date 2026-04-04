/**
 * Configuration factory function for @nestjs/config.
 * Provides typed access to environment variables throughout the application.
 */
export const configuration = () => ({
  // Environment
  nodeEnv: process.env.NODE_ENV || "development",
  isProduction: process.env.NODE_ENV === "production",
  isDevelopment: process.env.NODE_ENV === "development",
  isTest: process.env.NODE_ENV === "test",

  // Server
  server: {
    port: parseInt(process.env.PORT || "4000", 10),
    apiUrl: process.env.API_URL || "http://localhost:4000",
    corsOrigin: process.env.CORS_ORIGIN || "http://localhost:3000",
  },

  // Database
  database: {
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    name: process.env.DB_NAME,
    port: parseInt(process.env.DB_PORT || "5432", 10),
    url: process.env.DATABASE_URL,
    directUrl: process.env.DIRECT_URL,
  },

  // JWT
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET,
    refreshSecret: process.env.JWT_REFRESH_SECRET,
  },

  // ML Service
  mlService: {
    url: process.env.ML_SERVICE_URL,
    authKey: process.env.ML_SERVICE_AUTH_KEY,
  },

  // Mail
  mail: {
    userEmail: process.env.USER_EMAIL,
    googleAppPassword: process.env.GOOGLE_APP_PASSWORD,
  },
});

export type AppConfiguration = ReturnType<typeof configuration>;
