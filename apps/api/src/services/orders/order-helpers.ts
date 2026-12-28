import {
  orderTable,
  eq,
  and,
  or,
  sql,
  gte,
  lte,
  isNull,
  TRANSLATE_FROM,
  TRANSLATE_TO,
  catalogTable,
  inArray,
  type orderDetailTable,
} from "@central-pc/database";
import type { Database } from "../types.js";
import { BadRequestError } from "../../errors/domain.errors.js";

interface OrderFilterParams {
  search?: string;
  estado?: (typeof orderTable.estado.enumValues)[number];
  sucursal_id?: number;
  cliente_id?: number;
  encargado_id?: number;
  solo_sin_asignar?: boolean;
  fecha_desde?: string;
  fecha_hasta?: string;
}

export function buildOrderWhereClause(filters: OrderFilterParams) {
  const conditions = [];

  if (filters.search && filters.search.trim().length > 0) {
    const sanitized = filters.search.trim().replace(/[%_\\]/g, "\\$&");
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

  if (filters.estado) {
    conditions.push(eq(orderTable.estado, filters.estado));
  }
  if (filters.sucursal_id) {
    conditions.push(eq(orderTable.sucursal_id, filters.sucursal_id));
  }
  if (filters.cliente_id) {
    conditions.push(eq(orderTable.cliente_id, filters.cliente_id));
  }
  if (filters.solo_sin_asignar) {
    conditions.push(isNull(orderTable.encargado_id));
  } else if (filters.encargado_id) {
    conditions.push(eq(orderTable.encargado_id, filters.encargado_id));
  }
  if (filters.fecha_desde) {
    conditions.push(gte(orderTable.fecha_emision, new Date(filters.fecha_desde)));
  }
  if (filters.fecha_hasta) {
    const endOfDay = new Date(`${filters.fecha_hasta}T23:59:59.999`);
    conditions.push(lte(orderTable.fecha_emision, endOfDay));
  }

  return conditions.length > 0 ? and(...conditions) : undefined;
}

interface DetalleItem {
  item_id?: number;
  nombre_personalizado?: string;
  precio_unitario: number;
  cantidad: number;
}

interface EquipoInput {
  tipo_equipo: string;
  descripcion: string;
  observaciones?: string;
  detalle: DetalleItem[];
}

export function collectCatalogItemIds(
  equipos: EquipoInput[],
  detalleSuelto?: DetalleItem[],
): number[] {
  const ids: number[] = [];
  for (const equipo of equipos) {
    for (const item of equipo.detalle) {
      if (item.item_id) ids.push(item.item_id);
    }
  }
  if (detalleSuelto) {
    for (const item of detalleSuelto) {
      if (item.item_id) ids.push(item.item_id);
    }
  }
  return ids;
}

type CatalogItem = typeof catalogTable.$inferSelect;

type TransactionLike = {
  select(): { from: (table: typeof catalogTable) => { where: (condition: any) => Promise<CatalogItem[]> } };
};

export async function loadAndValidateCatalogItems(
  tx: TransactionLike,
  catalogItemIds: number[],
): Promise<Map<number, CatalogItem>> {
  const catalogItems: CatalogItem[] =
    catalogItemIds.length > 0
      ? await tx
          .select()
          .from(catalogTable)
          .where(inArray(catalogTable.id, catalogItemIds))
      : [];

  const catalogMap = new Map<number, CatalogItem>(
    catalogItems.map((item) => [item.id, item]),
  );

  for (const itemId of catalogItemIds) {
    const catalogItem = catalogMap.get(itemId);
    if (!catalogItem) {
      throw new BadRequestError(
        `El item con ID ${itemId} no existe en el Catálogo`,
      );
    }
    if (!catalogItem.isActive) {
      throw new BadRequestError(
        `El item ${catalogItem.nombre} está desactivado en el catálogo`,
      );
    }
  }

  return catalogMap;
}

export function calculateOrderTotal(
  equipos: EquipoInput[],
  detalleSuelto?: DetalleItem[],
): number {
  let total = 0;
  for (const equipo of equipos) {
    for (const item of equipo.detalle) {
      total += item.precio_unitario * item.cantidad;
    }
  }
  if (detalleSuelto) {
    for (const item of detalleSuelto) {
      total += item.precio_unitario * item.cantidad;
    }
  }
  return total;
}

export function buildDetailInsert(
  item: DetalleItem,
  orderId: number,
  equipoId: number | null,
  catalogMap: Map<number, any>,
): typeof orderDetailTable.$inferInsert {
  let nombreSnapshot = item.nombre_personalizado ?? "Item personalizado";
  let itemIdFinal: number | null = null;

  if (item.item_id) {
    const catalogItem = catalogMap.get(item.item_id)!;
    nombreSnapshot = catalogItem.nombre;
    itemIdFinal = catalogItem.id;
  }

  return {
    order_id: orderId,
    equipo_id: equipoId,
    item_id: itemIdFinal,
    nombre_snap: nombreSnapshot,
    precio_unit_snap: item.precio_unitario.toFixed(2),
    cantidad: item.cantidad,
    subtotal: (item.precio_unitario * item.cantidad).toFixed(2),
  };
}
