import { z } from "zod";

export const tipoEquipoEnum = z.enum([
  "PC",
  "LAPTOP",
  "IMPRESORA",
  "CELULAR",
  "TABLET",
  "OTROS",
]);

export const estadoOrderEnum = z.enum([
  "RECEPCIONADA",
  "EN_DIAGNOSTICO",
  "ESPERANDO_APROBACION",
  "EN_REPARACION",
  "COMPLETADA",
  "ENTREGADA",
  "ANULADA",
]);

export const detalleItemSchema = z
  .object({
    item_id: z.number().optional(),
    nombre_personalizado: z.string().min(1).max(255).optional(),
    precio_unitario: z.number().nonnegative(),
    cantidad: z.number().min(1),
  })
  .refine(
    (d) => !!d.item_id !== !!d.nombre_personalizado,
    { message: "Debe tener item_id o nombre_personalizado, pero no ambos ni ninguno" },
  );

export const equipoSchema = z.object({
  tipo_equipo: tipoEquipoEnum,
  descripcion: z.string().min(1),
  observaciones: z.string().optional(),
  detalle: z
    .array(detalleItemSchema)
    .min(1, "Cada equipo debe tener almenos un item"),
});

export const createOrderSchema = z
  .object({
    cliente_id: z.number().optional(),
    observaciones: z.string().optional(),
    equipos: z.array(equipoSchema),
    detalle_suelto: z.array(detalleItemSchema).optional(),
  })
  .refine(
    (data) => {
      return data.equipos.length > 0 || (data.detalle_suelto?.length ?? 0) > 0;
    },
    {
      message: "La orden debe tener almenos 1 equipo o 1 detalle suelto",
    },
  );

export const listOrdersSchema = z
  .object({
    search: z.string().max(100).optional(),
    estado: estadoOrderEnum.optional(),
    cliente_id: z.number().optional(),
    encargado_id: z.number().optional(),
    solo_sin_asignar: z.boolean().optional(),
    fecha_desde: z.iso.date().optional(),
    fecha_hasta: z.iso.date().optional(),
    limit: z.number().min(1).max(500).default(20),
    offset: z.number().min(0).default(0),
  })
  .optional();

export const getOrderByIdSchema = z.object({
  id: z.number(),
});

export const updateOrderSchema = z
  .object({
    id: z.number(),
    observaciones: z.string().optional(),
    equipos: z.array(equipoSchema),
    detalle_suelto: z.array(detalleItemSchema).optional(),
  })
  .refine(
    (data) => {
      return data.equipos.length > 0 || (data.detalle_suelto?.length ?? 0) > 0;
    },
    {
      message: "La orden debe tener almenos 1 equipo o 1 detalle suelto",
    },
  );

export const changeOrderStatusSchema = z.object({
  id: z.number(),
  estado: estadoOrderEnum,
  notas: z.string().optional(),
});

export const assignTechnicianSchema = z.object({
  id: z.number(),
  encargado_id: z.number().nullable(),
  notas: z.string().optional(),
});

export const anularOrderSchema = z.object({
  id: z.number(),
  motivo: z.string().min(1, "El motivo de anulacion es obligatorio"),
});

const equipoBaseSchema = equipoSchema.pick({
  tipo_equipo: true,
  descripcion: true,
  detalle: true,
});

export type ListOrdersInput = z.infer<typeof listOrdersSchema>;
export type GetOrderByIdInput = z.infer<typeof getOrderByIdSchema>;
export type UpdateOrderInput = z.infer<typeof updateOrderSchema>;
export type ChangeOrderStatusInput = z.infer<typeof changeOrderStatusSchema>;
export type AssignTechnicianInput = z.infer<typeof assignTechnicianSchema>;
export type anularOrdenInput = z.infer<typeof anularOrderSchema>;
export type EquipoBase = z.infer<typeof equipoBaseSchema>;
export type TipoEquipo = z.infer<typeof tipoEquipoEnum>;
export type EstadoOrder = z.infer<typeof estadoOrderEnum>;
export type CreateOrderInput = z.infer<typeof createOrderSchema>;
