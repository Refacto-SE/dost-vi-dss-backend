import * as Joi from "joi";

/**
 * Joi validation schema for environment variables.
 * This ensures all required environment variables are present and valid
 * before the application starts.
 */
export const envValidationSchema = Joi.object({
  // Environment
  NODE_ENV: Joi.string()
    .valid("development", "production", "test")
    .default("development"),

  // Server Configuration
  PORT: Joi.number().port().default(4000),
  API_URL: Joi.string().uri().default("http://localhost:4000"),
  CORS_ORIGIN: Joi.alternatives()
    .try(
      Joi.string().uri(),
      Joi.string().pattern(/^https?:\/\/.+(,https?:\/\/.+)*$/), // Comma-separated URIs
    )
    .default("http://localhost:3000"),

  // Database Configuration
  DB_USER: Joi.string().required().messages({
    "any.required": "DB_USER is required for database connection",
  }),
  DB_PASSWORD: Joi.string().required().messages({
    "any.required": "DB_PASSWORD is required for database connection",
  }),
  DB_NAME: Joi.string().required().messages({
    "any.required": "DB_NAME is required for database connection",
  }),
  DB_PORT: Joi.number().port().default(5432),
  DATABASE_URL: Joi.string().required().messages({
    "any.required": "DATABASE_URL is required for Prisma connection",
  }),
  DIRECT_URL: Joi.string().optional().messages({
    "string.base": "DIRECT_URL must be a valid database connection string",
  }),

  // JWT Configuration (critical for authentication)
  JWT_ACCESS_SECRET: Joi.string().min(32).required().messages({
    "any.required": "JWT_ACCESS_SECRET is required for authentication",
    "string.min":
      "JWT_ACCESS_SECRET should be at least 32 characters for security",
  }),
  JWT_REFRESH_SECRET: Joi.string().min(32).required().messages({
    "any.required": "JWT_REFRESH_SECRET is required for authentication",
    "string.min":
      "JWT_REFRESH_SECRET should be at least 32 characters for security",
  }),

  // ML Service Configuration
  ML_SERVICE_URL: Joi.string().uri().required().messages({
    "any.required": "ML_SERVICE_URL is required for ML integration",
  }),
  ML_SERVICE_AUTH_KEY: Joi.string().when("NODE_ENV", {
    is: "production",
    then: Joi.required().messages({
      "any.required": "ML_SERVICE_AUTH_KEY is required in production",
    }),
    otherwise: Joi.optional(),
  }),

  // Mail Configuration
  USER_EMAIL: Joi.string().email().optional(),
  GOOGLE_APP_PASSWORD: Joi.string().optional(),
}).options({
  // Allow unknown keys (for other env vars that may be present)
  allowUnknown: true,
  // Remove unknown keys from validated output
  stripUnknown: false,
});
