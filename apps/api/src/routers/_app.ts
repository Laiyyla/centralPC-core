import { router } from "../procedures/index.js";
import { authRouter } from "./auth.js";
import { branchesRouter } from "./branches.js";
import { clientsRouter } from "./clients.js";
import { catalogRouter } from "./catalog.js";
import { ordersRouter } from "./orders.js";
import { paymentsRouter } from "./payments.js";
export const appRouter = router({
  auth: authRouter,
  branches: branchesRouter,
  clients: clientsRouter,
  catalog: catalogRouter,
  orders: ordersRouter,
  payments: paymentsRouter,
});

export type AppRouter = typeof appRouter;
