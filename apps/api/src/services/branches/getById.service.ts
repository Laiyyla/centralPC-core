import { branchTable, eq } from "@central-pc/database";
import { GetBranchByIdInput } from "@central-pc/schemas";
import type { Database } from "../types.js";
import { NotFoundError } from "../../errors/domain.errors.js";

export class GetBranchByIdService {
  constructor(private db: Database) {}

  async execute(input: GetBranchByIdInput) {
    const [branch] = await this.db
      .select()
      .from(branchTable)
      .where(eq(branchTable.id, input.id));

    if (!branch) {
      throw new NotFoundError("Sucursal no encontrada");
    }

    return branch;
  }
}
