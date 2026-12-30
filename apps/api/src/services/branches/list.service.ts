import type { Database } from "../types.js";
import { ListBranchesInput } from "@central-pc/schemas";
import { branchTable, eq, and, count } from "@central-pc/database";

export class ListBranchesService {
  constructor(private db: Database) {}

  async execute(input: ListBranchesInput) {
    const {
      includeInactive,
      limit = 50,
      offset = 0,
    } = input ?? {
      includeInactive: false,
      limit: 50,
      offset: 0,
    };

    const conditions = [];

    if (!includeInactive) {
      conditions.push(eq(branchTable.isActive, true));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [data, [{ total }]] = await Promise.all([
      this.db
        .select()
        .from(branchTable)
        .where(whereClause)
        .limit(limit)
        .offset(offset),
      this.db
        .select({ total: count() })
        .from(branchTable)
        .where(whereClause),
    ]);

    return { data, total };
  }
}
