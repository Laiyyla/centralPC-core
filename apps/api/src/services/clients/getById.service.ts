import { GetClientByIdInput } from "@central-pc/schemas";
import type { Database } from "../types.js";
import { clientTable, eq } from "@central-pc/database";
import { NotFoundError } from "../../errors/domain.errors.js";

export class GetClientByIdService {
  constructor(private db: Database) {}

  async execute(input: GetClientByIdInput) {
    const client = await this.db.query.clientTable.findFirst({
      where: eq(clientTable.id, input.id),
      with: {
        orders: {
          columns: {
            id: true,
            correlativo: true,
            estado: true,
            total: true,
            fecha_emision: true,
          },
          orderBy: (orders, { desc }) => [desc(orders.fecha_emision)],
          limit: 50,
        },
      },
    });

    if (!client) {
      throw new NotFoundError("Cliente no Encontrado");
    }

    return client;
  }
}
