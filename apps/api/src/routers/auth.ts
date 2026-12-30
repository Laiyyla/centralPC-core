import {
  router,
  publicProcedure,
  authedProcedure,
  adminProcedure,
} from "../procedures/index.js";
import "@fastify/cookie";
import { registerSchema, loginSchema, updateUserSchema, toggleUserActiveSchema } from "@central-pc/schemas";
import { usersTable, eq, type roleEnum } from "@central-pc/database";
import { env } from "../env.js";

type ListedUser = {
  id: number;
  nombre: string;
  rol: (typeof roleEnum.enumValues)[number];
  user_name?: string;
  isActive?: boolean;
};

export const authRouter = router({
  register: adminProcedure
    .input(registerSchema)
    .mutation(async ({ ctx, input }) => {
      return await ctx.services.auth.register.execute(input);
    }),
  login: publicProcedure.input(loginSchema).mutation(async ({ ctx, input }) => {
    return await ctx.services.auth.login.execute(input);
  }),
  logout: publicProcedure.mutation(async ({ ctx }) => {
    ctx.res.clearCookie("token", {
      path: "/",
      httpOnly: true,
      secure: env.NODE_ENV === "production",
      sameSite: "lax",
    });
    return { success: true };
  }),
  me: authedProcedure.query(async ({ ctx }) => {
    return {
      id: ctx.user.id,
      nombre: ctx.user.nombre,
      rol: ctx.user.rol,
    };
  }),
  listUsers: authedProcedure.query(async ({ ctx }): Promise<ListedUser[]> => {
    if (ctx.user.rol === "admin") {
      return await ctx.db
        .select({
          id: usersTable.id,
          nombre: usersTable.nombre,
          user_name: usersTable.user_name,
          rol: usersTable.rol,
          isActive: usersTable.isActive,
        })
        .from(usersTable)
        .limit(100);
    }

    return await ctx.db
      .select({
        id: usersTable.id,
        nombre: usersTable.nombre,
        rol: usersTable.rol,
      })
      .from(usersTable)
      .where(eq(usersTable.isActive, true))
      .limit(100);
  }),
  updateUser: adminProcedure
    .input(updateUserSchema)
    .mutation(async ({ ctx, input }) => {
      return await ctx.services.auth.updateUser.execute(input);
    }),
  toggleUserActive: adminProcedure
    .input(toggleUserActiveSchema)
    .mutation(async ({ ctx, input }) => {
      return await ctx.services.auth.toggleUserActive.execute(input, {
        userId: ctx.user.id,
      });
    }),
});
