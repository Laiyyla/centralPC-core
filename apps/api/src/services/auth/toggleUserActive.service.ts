import { usersTable, eq } from "@central-pc/database";
import { ToggleUserActiveInput } from "@central-pc/schemas";
import type { Database } from "../types.js";
import { BadRequestError, NotFoundError } from "../../errors/domain.errors.js";

interface ToggleUserActiveContext {
  userId: number;
}

export class ToggleUserActiveService {
  constructor(private db: Database) {}

  async execute(input: ToggleUserActiveInput, ctx: ToggleUserActiveContext) {
    if (input.id === ctx.userId && !input.activo) {
      throw new BadRequestError("No puedes desactivar tu propia cuenta");
    }

    const [updated] = await this.db
      .update(usersTable)
      .set({ isActive: input.activo })
      .where(eq(usersTable.id, input.id))
      .returning({
        id: usersTable.id,
        nombre: usersTable.nombre,
        user_name: usersTable.user_name,
        rol: usersTable.rol,
        isActive: usersTable.isActive,
      });

    if (!updated) {
      throw new NotFoundError("Usuario no encontrado");
    }

    return updated;
  }
}
