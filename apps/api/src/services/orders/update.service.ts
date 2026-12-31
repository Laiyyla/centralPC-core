import { UpdateOrderInput } from "@central-pc/schemas";
import type { Database } from "../types.js";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from "../../errors/domain.errors.js";
import {
  orderTable,
  orderDetailTable,
  deviceTable,
  orderHistoryTable,
  eq,
} from "@central-pc/database";
import {
  collectCatalogItemIds,
  loadAndValidateCatalogItems,
  calculateOrderTotal,
  buildDetailInsert,
} from "./order-helpers.js";

interface UpdateOrderContext {
  userId: number;
  userRole?: string;
}

export class UpdateOrderService {
  constructor(private db: Database) {}

  async execute(input: UpdateOrderInput, ctx: UpdateOrderContext) {
    const catalogItemIds = collectCatalogItemIds(input.equipos, input.detalle_suelto);

    return await this.db.transaction(async (tx) => {
      const [orden] = await tx
        .select({
          id: orderTable.id,
          estado: orderTable.estado,
          encargado_id: orderTable.encargado_id,
          observaciones: orderTable.observaciones,
        })
        .from(orderTable)
        .where(eq(orderTable.id, input.id))
        .for("update");

      if (!orden) {
        throw new NotFoundError("Orden no encontrada");
      }

      const isAdmin = ctx.userRole === "admin";
      const isEncargado = orden.encargado_id === ctx.userId;
      if (!isAdmin && !isEncargado) {
        throw new ForbiddenError(
          "Solo el técnico asignado o un administrador pueden editar esta orden",
        );
      }

      const estadosEditables = [
        "RECEPCIONADA",
        "EN_DIAGNOSTICO",
        "ESPERANDO_APROBACION",
        "EN_REPARACION",
      ];

      if (!estadosEditables.includes(orden.estado)) {
        throw new BadRequestError(
          `La orden en estado ${orden.estado} no permite edición`,
        );
      }

      const catalogMap = await loadAndValidateCatalogItems(tx, catalogItemIds);
      const totalCalculado = calculateOrderTotal(input.equipos, input.detalle_suelto);

      await tx
        .update(orderTable)
        .set({
          observaciones: input.observaciones ?? orden.observaciones,
          total: totalCalculado.toFixed(2),
        })
        .where(eq(orderTable.id, orden.id));

      await tx
        .delete(orderDetailTable)
        .where(eq(orderDetailTable.order_id, orden.id));
      await tx
        .delete(deviceTable)
        .where(eq(deviceTable.order_id, orden.id));

      const detailsToInsert: Array<typeof orderDetailTable.$inferInsert> = [];

      if (input.equipos.length > 0) {
        const deviceValues = input.equipos.map((equipoData) => ({
          order_id: orden.id,
          tipo_equipo: equipoData.tipo_equipo,
          descripcion: equipoData.descripcion,
          observaciones: equipoData.observaciones,
        }));

        const insertedDevices = await tx
          .insert(deviceTable)
          .values(deviceValues)
          .returning();

        for (let i = 0; i < input.equipos.length; i++) {
          const equipoData = input.equipos[i];
          const nuevoEquipo = insertedDevices[i];
          for (const item of equipoData.detalle) {
            detailsToInsert.push(
              buildDetailInsert(item, orden.id, nuevoEquipo.id, catalogMap),
            );
          }
        }
      }

      if (input.detalle_suelto) {
        for (const item of input.detalle_suelto) {
          detailsToInsert.push(
            buildDetailInsert(item, orden.id, null, catalogMap),
          );
        }
      }

      if (detailsToInsert.length > 0) {
        await tx.insert(orderDetailTable).values(detailsToInsert);
      }

      await tx.insert(orderHistoryTable).values({
        order_id: orden.id,
        user_id: ctx.userId,
        accion: "EDICION_DETALLE",
        estado_anterior: orden.estado,
        estado_nuevo: orden.estado,
        notas: input.observaciones ?? "Edición de equipos y detalles de la orden",
      });

      return { id: orden.id, total: totalCalculado };
    });
  }
}
