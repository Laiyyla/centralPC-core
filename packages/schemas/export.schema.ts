import { z } from "zod";
import { estadoOrderEnum } from "./order.schema.js";
import { metodoPagoEnum } from "./payments.schema.js";

export const estadoPagoEnum = z.enum(["ACTIVO", "ANULADO"]);

const optionalPositiveInt = z.coerce.number().int().positive().optional();

const optionalQueryBoolean = z
  .union([z.boolean(), z.enum(["true", "false"])])
  .transform((val) => (typeof val === "string" ? val === "true" : val))
  .optional();

export const exportOrdersSchema = z.object({
  search: z.string().max(100).optional(),
  estado: estadoOrderEnum.optional(),
  sucursal_id: optionalPositiveInt,
  cliente_id: optionalPositiveInt,
  encargado_id: optionalPositiveInt,
  solo_sin_asignar: optionalQueryBoolean,
  fecha_desde: z.iso.date().optional(),
  fecha_hasta: z.iso.date().optional(),
});

export const exportPaymentsSchema = z.object({
  estado: estadoPagoEnum.optional(),
  metodo: metodoPagoEnum.optional(),
  sucursal_id: optionalPositiveInt,
  fecha_desde: z.iso.date().optional(),
  fecha_hasta: z.iso.date().optional(),
});

export const exportAccountingSchema = z.object({
  sucursal_id: optionalPositiveInt,
  fecha_desde: z.iso.date().optional(),
  fecha_hasta: z.iso.date().optional(),
});

export type ExportOrdersInput = z.infer<typeof exportOrdersSchema>;
export type ExportPaymentsInput = z.infer<typeof exportPaymentsSchema>;
export type ExportAccountingInput = z.infer<typeof exportAccountingSchema>;
