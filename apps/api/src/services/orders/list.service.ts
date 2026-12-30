import { ListOrdersInput } from "@central-pc/schemas";
import { orderTable, count } from "@central-pc/database";
import type { Database } from "../types.js";
import { buildOrderWhereClause } from "./order-helpers.js";

export class ListOrdersService {
  constructor(private db: Database) {}

  async execute(input: ListOrdersInput) {
    const { limit = 20, offset = 0, ...filters } = input ?? { limit: 20, offset: 0 };

    const whereClause = buildOrderWhereClause(filters);

    const [orders, [{ total }]] = await Promise.all([
      this.db.query.orderTable.findMany({
        where: whereClause,
        with: {
          client: {
            columns: {
              id: true,
              nombre: true,
              telefono: true,
            },
          },
          user: {
            columns: {
              id: true,
              nombre: true,
            },
          },
          encargado: {
            columns: {
              id: true,
              nombre: true,
            },
          },
        },
        orderBy: (orders, { desc }) => [desc(orders.fecha_emision)],
        limit,
        offset,
      }),
      this.db
        .select({ total: count() })
        .from(orderTable)
        .where(whereClause),
    ]);

    return {
      data: orders.map((orden) => ({
        id: orden.id,
        correlativo: orden.correlativo,
        estado: orden.estado,
        fecha_emision: orden.fecha_emision,
        total: orden.total,
        observaciones: orden.observaciones,
        cliente: orden.client ?? null,
        usuario_creador: orden.user ?? null,
        encargado: orden.encargado ?? null,
      })),
      total,
    };
  }
}
