import { UpdateClientInput } from "@central-pc/schemas";
import type { Database } from "../types.js";
import { clientTable, eq } from "@central-pc/database";
import { NotFoundError } from "../../errors/domain.errors.js";

export class UpdateClientService {
  constructor(private db: Database) {}

  async execute(input: UpdateClientInput) {
    const { id, ...fields } = input;

    const updateData: Partial<typeof clientTable.$inferInsert> = {};
    if (fields.nombre !== undefined) updateData.nombre = fields.nombre;
    if (fields.telefono !== undefined) updateData.telefono = fields.telefono;
    if (fields.dni !== undefined) updateData.dni = fields.dni;
    if (fields.ruc !== undefined) updateData.ruc = fields.ruc;

    const [updated] = await this.db
      .update(clientTable)
      .set(updateData)
      .where(eq(clientTable.id, id))
      .returning();

    if (!updated) {
      throw new NotFoundError("Cliente no encontrado");
    }

    return updated;
  }
}
