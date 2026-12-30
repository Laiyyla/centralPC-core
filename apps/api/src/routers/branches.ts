import { router, authedProcedure, adminProcedure } from "../procedures/index.js";
import {
  createBranchSchema,
  updateBranchSchema,
  getBranchByIdSchema,
  listBranchesSchema,
  toggleBranchActiveSchema,
} from "@central-pc/schemas";

export const branchesRouter = router({
  create: adminProcedure
    .input(createBranchSchema)
    .mutation(async ({ ctx, input }) => {
      return await ctx.services.branches.create.execute(input);
    }),
  list: authedProcedure
    .input(listBranchesSchema)
    .query(async ({ ctx, input }) => {
      return await ctx.services.branches.list.execute(input);
    }),
  getById: authedProcedure
    .input(getBranchByIdSchema)
    .query(async ({ ctx, input }) => {
      return await ctx.services.branches.getById.execute(input);
    }),
  update: adminProcedure
    .input(updateBranchSchema)
    .mutation(async ({ ctx, input }) => {
      return await ctx.services.branches.update.execute(input);
    }),
  toggleActive: adminProcedure
    .input(toggleBranchActiveSchema)
    .mutation(async ({ ctx, input }) => {
      return await ctx.services.branches.toggleActive.execute(input);
    }),
});
