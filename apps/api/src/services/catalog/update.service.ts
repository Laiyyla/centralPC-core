import { catalogTable, eq } from "@central-pc/database";
import { UpdateItemInput } from "@central-pc/schemas";
import type { Database } from "../types.js";
import { BadRequestError, NotFoundError } from "../../errors/domain.errors.js";

export class UpdateCatalogService {
  constructor(private db: Database) {}

  async execute(input: UpdateItemInput) {
    const updateData: Partial<typeof catalogTable.$inferInsert> = {};
    if (input.nombre !== undefined) updateData.nombre = input.nombre;
    if (input.precio_referencial !== undefined)
      updateData.precio_ref = input.precio_referencial.toFixed(2);
    if (input.activo !== undefined) updateData.isActive = input.activo;

    if (Object.keys(updateData).length === 0) {
      throw new BadRequestError("Debe enviar al menos un campo para actualizar");
    }

    const [updatedItem] = await this.db
      .update(catalogTable)
      .set(updateData)
      .where(eq(catalogTable.id, input.id))
      .returning();

    if (!updatedItem) {
      throw new NotFoundError("Item no encontrado");
    }

    return updatedItem;
  }
}
