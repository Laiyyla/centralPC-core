import { branchTable } from "@central-pc/database";
import { CreateBranchInput } from "@central-pc/schemas";
import type { Database } from "../types.js";
import { ConflictError } from "../../errors/domain.errors.js";

export class CreateBranchService {
  constructor(private db: Database) {}

  async execute(input: CreateBranchInput) {
    const [result] = await this.db
      .insert(branchTable)
      .values({
        nombre: input.nombre,
        serie: input.serie,
        RUC: input.RUC,
      })
      .onConflictDoNothing({
        target: [branchTable.serie],
      })
      .returning();

    if (!result) {
      throw new ConflictError("Ya existe una sucursal con esa serie");
    }

    return result;
  }
}
