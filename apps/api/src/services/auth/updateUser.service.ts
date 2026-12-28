import { usersTable, eq } from "@central-pc/database";
import { UpdateUserInput } from "@central-pc/schemas";
import type { Database } from "../types.js";
import bcrypt from "bcrypt";
import { BadRequestError, NotFoundError } from "../../errors/domain.errors.js";

export class UpdateUserService {
  constructor(private db: Database) {}

  async execute(input: UpdateUserInput) {
    const { id, ...fields } = input;

    const updateData: Partial<typeof usersTable.$inferInsert> = {};
    if (fields.nombre !== undefined) updateData.nombre = fields.nombre;
    if (fields.rol !== undefined) updateData.rol = fields.rol;
    if (fields.password !== undefined) {
      updateData.password_hash = await bcrypt.hash(fields.password, 12);
    }

    if (Object.keys(updateData).length === 0) {
      throw new BadRequestError("Debe enviar al menos un campo para actualizar");
    }

    const [updated] = await this.db
      .update(usersTable)
      .set(updateData)
      .where(eq(usersTable.id, id))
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
