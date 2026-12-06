import { z } from "zod";

export const createClientSchema = z.object({
  nombre: z.string().min(1).max(255),
  telefono: z
    .string()
    .min(7, "El teléfono debe tener al menos 7 dígitos")
    .max(20)
    .regex(/^\d+$/, "El teléfono solo debe contener números"),
  dni: z
    .string()
    .length(8, "El DNI debe tener exactamente 8 dígitos")
    .regex(/^\d+$/, "El DNI solo debe contener números")
    .optional(),
  ruc: z
    .string()
    .length(11, "El RUC debe tener exactamente 11 dígitos")
    .regex(/^\d+$/, "El RUC solo debe contener números")
    .optional(),
});

export const searchClientSchema = z.object({
  query: z.string().min(1),
  limit: z.number().min(1).max(50).default(10),
});

export const getClientByIdSchema = z.object({
  id: z.number(),
});

export const listClientsSchema = z
  .object({
    limit: z.number().min(1).max(100).default(50).optional(),
    offset: z.number().min(0).default(0).optional(),
  })
  .optional();

export const updateClientSchema = z.object({
  id: z.number(),
  nombre: z.string().min(1).max(255).optional(),
  telefono: z
    .string()
    .min(7, "El teléfono debe tener al menos 7 dígitos")
    .max(20)
    .regex(/^\d+$/, "El teléfono solo debe contener números")
    .optional(),
  dni: z
    .string()
    .length(8, "El DNI debe tener exactamente 8 dígitos")
    .regex(/^\d+$/, "El DNI solo debe contener números")
    .nullable()
    .optional(),
  ruc: z
    .string()
    .length(11, "El RUC debe tener exactamente 11 dígitos")
    .regex(/^\d+$/, "El RUC solo debe contener números")
    .nullable()
    .optional(),
});

export type CreateClientInput = z.infer<typeof createClientSchema>;
export type UpdateClientInput = z.infer<typeof updateClientSchema>;
export type SearchClientInput = z.infer<typeof searchClientSchema>;
export type ListClientsInput = z.infer<typeof listClientsSchema>;
export type GetClientByIdInput = z.infer<typeof getClientByIdSchema>;
