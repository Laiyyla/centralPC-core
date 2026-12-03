import { z } from "zod";

export const itemTypeEnum = z.enum(["servicio", "producto", "combo"]);

export const createComboSchema = z.object({
  nombre: z.string().min(1).max(255),
  precio_referencial: z.coerce.number().positive(),
  componentes: z
    .array(
      z.object({
        componente_item_id: z.number(),
        cantidad: z.number().min(1),
      }),
    )
    .min(2, "Un combo debe tener almenos 2 Componentes"),
});

export const createItemSchema = z.object({
  tipo: itemTypeEnum,
  nombre: z.string().min(1).max(255),
  precio_referencial: z.number().positive("El precio debe ser mayor a 0"),
  // Lo de activo, en la bd esta defaulteado a true
});

export const updateItemSchema = z.object({
  id: z.number(),
  nombre: z.string().min(1).max(255).optional(),
  precio_referencial: z
    .number()
    .positive("El precio debe ser mayor a 0")
    .optional(),
  activo: z.boolean().optional(),
});

export const listItemsSchema = z
  .object({
    search: z.string().max(100).optional(),
    tipo: itemTypeEnum.optional(),
    includeInactive: z.boolean().default(false).optional(),
    limit: z.number().min(1).max(500).default(50).optional(),
    offset: z.number().min(0).default(0).optional(),
  })
  .optional();

export const getByIdSchema = z.object({
  id: z.number(),
});

export const toggleActiveSchema = z.object({
  id: z.number(),
  activo: z.boolean(),
});

export type CreateItemInput = z.infer<typeof createItemSchema>;
export type UpdateItemInput = z.infer<typeof updateItemSchema>;
export type ListItemsInput = z.infer<typeof listItemsSchema>;
export type GetByIdInput = z.infer<typeof getByIdSchema>;
export type ToggleActiveInput = z.infer<typeof toggleActiveSchema>;
export type CreateComboInput = z.infer<typeof createComboSchema>;
