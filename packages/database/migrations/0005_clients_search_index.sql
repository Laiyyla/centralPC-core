-- Índice GIN trgm para búsqueda ILIKE en nombre de clientes (normalizado)
-- Requiere pg_trgm (ya habilitada en migración 0004)
CREATE INDEX IF NOT EXISTS "idx_clients_nombre_trgm"
  ON "clients" USING GIN (
    translate(lower("nombre"), 'áéíóúàèìòùäëïöüñÁÉÍÓÚÑ', 'aeiouaeiouaeiounAEIOUN') gin_trgm_ops
  );
