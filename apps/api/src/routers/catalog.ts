import { router, authedProcedure, adminProcedure } from "../procedures/index.js";
import {
  createItemSchema,
  updateItemSchema,
  listItemsSchema,
  getByIdSchema,
  toggleActiveSchema,
  createComboSchema,
} from "@central-pc/schemas";

export const catalogRouter = router({
  create: adminProcedure
    .input(createItemSchema)
    .mutation(async ({ ctx, input }) => {
      return await ctx.services.catalog.create.execute(input);
    }),
  list: authedProcedure.input(listItemsSchema).query(async ({ ctx, input }) => {
    return await ctx.services.catalog.list.execute(input);
  }),
  getById: authedProcedure
    .input(getByIdSchema)
    .query(async ({ ctx, input }) => {
      return await ctx.services.catalog.getById.execute(input);
    }),
  update: adminProcedure
    .input(updateItemSchema)
    .mutation(async ({ ctx, input }) => {
      return await ctx.services.catalog.update.execute(input);
    }),
  toggleActive: adminProcedure
    .input(toggleActiveSchema)
    .mutation(async ({ ctx, input }) => {
      return await ctx.services.catalog.toggleActive.execute(input);
    }),
  createCombo: adminProcedure
    .input(createComboSchema)
    .mutation(async ({ ctx, input }) => {
      return await ctx.services.catalog.createCombo.execute(input);
    }),
});
