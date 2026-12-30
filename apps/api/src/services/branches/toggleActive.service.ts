import { branchTable, eq } from "@central-pc/database";
import { ToggleBranchActiveInput } from "@central-pc/schemas";
import type { Database } from "../types.js";
import { NotFoundError } from "../../errors/domain.errors.js";

export class ToggleBranchActiveService {
  constructor(private db: Database) {}

  async execute(input: ToggleBranchActiveInput) {
    const [toggled] = await this.db
      .update(branchTable)
      .set({ isActive: input.activo })
      .where(eq(branchTable.id, input.id))
      .returning();

    if (!toggled) {
      throw new NotFoundError("Sucursal no encontrada");
    }

    return toggled;
  }
}
