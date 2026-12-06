import { usersTable, eq } from "@central-pc/database";
import { RegisterInput } from "@central-pc/schemas";
import { Database } from "../types.js";
import bcrypt from "bcrypt";
import { ConflictError } from "../../errors/domain.errors.js";

export class RegisterService {
  constructor(private db: Database) {}

  async execute(input: RegisterInput) {
    const existingUser = await this.db
      .select({ id: usersTable.id })
      .from(usersTable)
      .where(eq(usersTable.user_name, input.user_name))
      .limit(1);

    if (existingUser.length > 0) {
      throw new ConflictError("El nombre de Usuario ya esta en uso");
    }

    const hashedPassword = await bcrypt.hash(input.password, 12);

    const [newUser] = await this.db
      .insert(usersTable)
      .values({
        nombre: input.nombre,
        user_name: input.user_name,
        password_hash: hashedPassword,
        rol: input.rol,
      })
      .returning({
        id: usersTable.id,
        nombre: usersTable.nombre,
        user_name: usersTable.user_name,
        rol: usersTable.rol,
        isActive: usersTable.isActive,
      });
    return newUser;
  }
}
