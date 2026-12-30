import { z } from "zod";

export const createBranchSchema = z.object({
  nombre: z.string().min(1, "El nombre es requerido").max(100),
  serie: z
    .string()
    .length(4, "La serie debe tener exactamente 4 caracteres")
    .regex(/^[A-Z0-9]+$/, "La serie solo debe contener letras mayúsculas y números"),
  RUC: z
    .string()
    .length(11, "El RUC debe tener exactamente 11 dígitos")
    .regex(/^\d+$/, "El RUC solo debe contener números"),
});

export const updateBranchSchema = z.object({
  id: z.number(),
  nombre: z.string().min(1).max(100).optional(),
  RUC: z
    .string()
    .length(11, "El RUC debe tener exactamente 11 dígitos")
    .regex(/^\d+$/, "El RUC solo debe contener números")
    .optional(),
});

export const getBranchByIdSchema = z.object({
  id: z.number(),
});

export const listBranchesSchema = z
  .object({
    includeInactive: z.boolean().default(false).optional(),
    limit: z.number().min(1).max(100).default(50).optional(),
    offset: z.number().min(0).default(0).optional(),
  })
  .optional();

export const toggleBranchActiveSchema = z.object({
  id: z.number(),
  activo: z.boolean(),
});

export type CreateBranchInput = z.infer<typeof createBranchSchema>;
export type UpdateBranchInput = z.infer<typeof updateBranchSchema>;
export type GetBranchByIdInput = z.infer<typeof getBranchByIdSchema>;
export type ListBranchesInput = z.infer<typeof listBranchesSchema>;
export type ToggleBranchActiveInput = z.infer<typeof toggleBranchActiveSchema>;
