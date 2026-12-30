import { ChangeOrderStatusInput } from "@central-pc/schemas";
import type { Database } from "../types.js";
import { orderTable, orderHistoryTable, eq } from "@central-pc/database";
import { BadRequestError, ForbiddenError, NotFoundError } from "../../errors/domain.errors.js";

interface ChangeStatusContext {
  userId: number;
  userRole?: string;
}

const VALID_TRANSITIONS: Record<string, string[]> = {
  RECEPCIONADA: ["EN_DIAGNOSTICO"],
  EN_DIAGNOSTICO: ["ESPERANDO_APROBACION", "EN_REPARACION"],
  ESPERANDO_APROBACION: ["EN_REPARACION", "EN_DIAGNOSTICO"],
  EN_REPARACION: ["COMPLETADA"],
  COMPLETADA: ["ENTREGADA"],
};

export class ChangeOrderStatusService {
  constructor(private db: Database) {}

  async execute(input: ChangeOrderStatusInput, ctx: ChangeStatusContext) {
    return await this.db.transaction(async (tx) => {
      const [orden] = await tx
        .select({
          id: orderTable.id,
          estado: orderTable.estado,
          encargado_id: orderTable.encargado_id,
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
          "Solo el técnico asignado o un administrador pueden cambiar el estado de esta orden",
        );
      }

      if (orden.estado === "ANULADA") {
        throw new BadRequestError("No se puede cambiar el estado de una orden anulada");
      }

      if (orden.estado === input.estado) {
        throw new BadRequestError(
          `La orden ya se encuentra en estado ${orden.estado}`,
        );
      }

      const allowed = VALID_TRANSITIONS[orden.estado];
      if (!allowed || !allowed.includes(input.estado)) {
        throw new BadRequestError(
          `Transición no permitida: ${orden.estado} → ${input.estado}`,
        );
      }

      const [ordenActualizada] = await tx
        .update(orderTable)
        .set({
          estado: input.estado,
        })
        .where(eq(orderTable.id, orden.id))
        .returning();

      await tx.insert(orderHistoryTable).values({
        order_id: orden.id,
        user_id: ctx.userId,
        accion: "CAMBIO_ESTADO",
        estado_anterior: orden.estado,
        estado_nuevo: input.estado,
        notas: input.notas ?? `Estado actualizado a ${input.estado}`,
      });

      return ordenActualizada;
    });
  }
}
