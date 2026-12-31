import { CreateOrderInput } from "@central-pc/schemas";
import type { Database } from "../types.js";
import { NotFoundError } from "../../errors/domain.errors.js";
import { env } from "../../env.js";
import {
  orderTable,
  branchTable,
  orderDetailTable,
  clientTable,
  deviceTable,
  eq,
} from "@central-pc/database";
import {
  collectCatalogItemIds,
  loadAndValidateCatalogItems,
  calculateOrderTotal,
  buildDetailInsert,
} from "./order-helpers.js";

interface CreateOrderContext {
  userId: number;
}

export class CreateOrderService {
  constructor(private db: Database) {}

  async execute(input: CreateOrderInput, ctx: CreateOrderContext) {
    const sucursalId = env.SUCURSAL_ID;
    const catalogItemIds = collectCatalogItemIds(input.equipos, input.detalle_suelto);

    const result = await this.db.transaction(async (tx) => {
      const catalogMap = await loadAndValidateCatalogItems(tx, catalogItemIds);

      const [branch] = await tx
        .select()
        .from(branchTable)
        .where(eq(branchTable.id, sucursalId))
        .for("update");
      if (!branch) {
        throw new NotFoundError("Sucursal no Encontrada");
      }
      const nuevoCorrelativo = branch.ultimo_correlativo + 1;

      await tx
        .update(branchTable)
        .set({ ultimo_correlativo: nuevoCorrelativo })
        .where(eq(branchTable.id, sucursalId));

      const totalCalculado = calculateOrderTotal(input.equipos, input.detalle_suelto);

      if (input.cliente_id) {
        const [cliente] = await tx
          .select()
          .from(clientTable)
          .where(eq(clientTable.id, input.cliente_id));
        if (!cliente) {
          throw new NotFoundError("El cliente no existe");
        }
      }

      const [orden] = await tx
        .insert(orderTable)
        .values({
          sucursal_id: sucursalId,
          correlativo: nuevoCorrelativo,
          cliente_id: input.cliente_id ?? null,
          user_id: ctx.userId,
          estado: "RECEPCIONADA",
          total: totalCalculado.toFixed(2),
          observaciones: input.observaciones ?? null,
        })
        .returning();

      const allDetailsToInsert: Array<typeof orderDetailTable.$inferInsert> = [];

      if (input.equipos.length > 0) {
        const deviceValues = input.equipos.map((equipo) => ({
          order_id: orden.id,
          tipo_equipo: equipo.tipo_equipo,
          descripcion: equipo.descripcion,
          observaciones: equipo.observaciones ?? null,
        }));

        const insertedDevices = await tx
          .insert(deviceTable)
          .values(deviceValues)
          .returning();

        for (let i = 0; i < input.equipos.length; i++) {
          const equipo = input.equipos[i];
          const device = insertedDevices[i];
          for (const item of equipo.detalle) {
            allDetailsToInsert.push(
              buildDetailInsert(item, orden.id, device.id, catalogMap),
            );
          }
        }
      }

      if (input.detalle_suelto && input.detalle_suelto.length > 0) {
        for (const item of input.detalle_suelto) {
          allDetailsToInsert.push(
            buildDetailInsert(item, orden.id, null, catalogMap),
          );
        }
      }

      if (allDetailsToInsert.length > 0) {
        await tx.insert(orderDetailTable).values(allDetailsToInsert);
      }
      return orden;
    });
    return result;
  }
}
