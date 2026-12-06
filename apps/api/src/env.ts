import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.url(),
  JWT_SECRET: z
    .string()
    .min(16, "El secret JWT debe ser de almenos 16 caracteres"),
  COOKIE_SECRET: z
    .string()
    .min(
      16,
      "La frase para el Cookie Secret debe ser de almenos 16 caracteres",
    ),
  SERVER_PORT: z.coerce.number().default(3000),
  CORS_ORIGIN: z.string().default("http://localhost:5173"),
  RUC: z.string().length(11, "El RUC de la empresa es obligatorio y debe tener 11 dígitos"),
  SUCURSAL_ID: z.coerce.number().int().positive("El ID de sucursal es obligatorio"),
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
});

export const env = envSchema.parse(process.env);
