-- Índice en order_history.order_id para acelerar carga de historial por orden
CREATE INDEX IF NOT EXISTS "idx_order_history_order_id"
  ON "order_history" ("order_id");

-- Índice en orders.encargado_id para filtros por técnico asignado
CREATE INDEX IF NOT EXISTS "idx_orders_encargado_id"
  ON "orders" ("encargado_id");

-- Índice GIN trgm para búsqueda ILIKE en nombre de usuarios (normalizado)
-- Usado en la búsqueda de órdenes por nombre de técnico encargado
-- Requiere pg_trgm (ya habilitada en migración 0004)
CREATE INDEX IF NOT EXISTS "idx_users_nombre_trgm"
  ON "users" USING GIN (
    translate(lower("nombre"), 'áéíóúàèìòùäëïöüñÁÉÍÓÚÑ', 'aeiouaeiouaeiounAEIOUN') gin_trgm_ops
  );
