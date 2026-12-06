import { ListClientsInput } from "@central-pc/schemas";
import type { Database } from "../types.js";
import { clientTable, count } from "@central-pc/database";

export class ListClientService {
  constructor(private db: Database) {}

  async execute(input: ListClientsInput) {
    const { limit = 50, offset = 0 } = input ?? {};

    const [data, [{ total }]] = await Promise.all([
      this.db
        .select()
        .from(clientTable)
        .orderBy(clientTable.id)
        .limit(limit)
        .offset(offset),
      this.db.select({ total: count() }).from(clientTable),
    ]);

    return { data, total };
  }
}
