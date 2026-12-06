import { GetPagoByIdInput } from "@central-pc/schemas";
import { paymentTable, eq, desc } from "@central-pc/database";
import { Database } from "../types.js";

export class ListPaymentByOrderService {
  constructor(private db: Database) {}
  async execute(input: GetPagoByIdInput) {
    const pagos = await this.db
      .select()
      .from(paymentTable)
      .where(eq(paymentTable.order_id, input.order_id))
      .orderBy(desc(paymentTable.fecha_pago));
    return pagos;
  }
}
