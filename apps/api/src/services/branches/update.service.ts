import { branchTable, eq } from "@central-pc/database";
import { UpdateBranchInput } from "@central-pc/schemas";
import type { Database } from "../types.js";
import { BadRequestError, NotFoundError } from "../../errors/domain.errors.js";

export class UpdateBranchService {
  constructor(private db: Database) {}

  async execute(input: UpdateBranchInput) {
    const updateData: Partial<typeof branchTable.$inferInsert> = {};
    if (input.nombre !== undefined) updateData.nombre = input.nombre;
    if (input.RUC !== undefined) updateData.RUC = input.RUC;

    if (Object.keys(updateData).length === 0) {
      throw new BadRequestError("Debe enviar al menos un campo para actualizar");
    }

    const [updated] = await this.db
      .update(branchTable)
      .set(updateData)
      .where(eq(branchTable.id, input.id))
      .returning();

    if (!updated) {
      throw new NotFoundError("Sucursal no encontrada");
    }

    return updated;
  }
}
