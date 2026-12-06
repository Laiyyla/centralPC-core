import { ListOrdersInput } from "@central-pc/schemas";
import {
  orderTable,
  eq,
  and,
  or,
  sql,
  count,
  gte,
  lte,
  isNull,
  TRANSLATE_FROM,
  TRANSLATE_TO,
} from "@central-pc/database";
import type { Database } from "../types.js";

export class ListOrdersService {
  constructor(private db: Database) {}

  async execute(input: ListOrdersInput) {
    const {
      search,
      estado,
      cliente_id,
      encargado_id,
      solo_sin_asignar,
      fecha_desde,
      fecha_hasta,
      limit = 20,
      offset = 0,
    } = input ?? { limit: 20, offset: 0 };

    const conditions = [];

    if (search && search.trim().length > 0) {
      const sanitized = search.trim().replace(/[%_\\]/g, "\\$&");
      const normalized = sanitized
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase();
      const pattern = `%${normalized}%`;

      conditions.push(
        or(
          sql`${orderTable.correlativo}::text ILIKE ${pattern}`,
          sql`${orderTable.id}::text ILIKE ${pattern}`,
          sql`EXISTS (SELECT 1 FROM clients c WHERE c.id = ${orderTable.cliente_id} AND (translate(lower(c.nombre), ${TRANSLATE_FROM}, ${TRANSLATE_TO}) ILIKE ${pattern} OR c.telefono ILIKE ${pattern}))`,
          sql`EXISTS (SELECT 1 FROM users u WHERE u.id = ${orderTable.encargado_id} AND translate(lower(u.nombre), ${TRANSLATE_FROM}, ${TRANSLATE_TO}) ILIKE ${pattern})`,
        )!,
      );
    }

    if (estado) {
      conditions.push(eq(orderTable.estado, estado));
    }
    if (cliente_id) {
      conditions.push(eq(orderTable.cliente_id, cliente_id));
    }
    if (solo_sin_asignar) {
      conditions.push(isNull(orderTable.encargado_id));
    } else if (encargado_id) {
      conditions.push(eq(orderTable.encargado_id, encargado_id));
    }
    if (fecha_desde) {
      conditions.push(gte(orderTable.fecha_emision, new Date(fecha_desde)));
    }
    if (fecha_hasta) {
      conditions.push(lte(orderTable.fecha_emision, new Date(fecha_hasta)));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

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
