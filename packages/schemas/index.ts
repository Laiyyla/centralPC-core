// Auth Exports
export { registerSchema, loginSchema, updateUserSchema, toggleUserActiveSchema, userRolEnum } from "./auth.schema.js";
export type { RegisterInput, LoginInput, UpdateUserInput, ToggleUserActiveInput, UserRol } from "./auth.schema.js";

// Catalog Exports

export {
  createComboSchema,
  createItemSchema,
  getByIdSchema,
  listItemsSchema,
  toggleActiveSchema,
  updateItemSchema,
  itemTypeEnum,
} from "./catalog.schema.js";

export type {
  CreateComboInput,
  CreateItemInput,
  GetByIdInput,
  ListItemsInput,
  ToggleActiveInput,
  UpdateItemInput,
} from "./catalog.schema.js";

// Clients Exports

export {
  createClientSchema,
  updateClientSchema,
  getClientByIdSchema,
  listClientsSchema,
  searchClientSchema,
} from "./clients.schema.js";

export type {
  CreateClientInput,
  UpdateClientInput,
  ListClientsInput,
  SearchClientInput,
  GetClientByIdInput,
} from "./clients.schema.js";

// Order Exports

export {
  detalleItemSchema,
  anularOrderSchema,
  createOrderSchema,
  updateOrderSchema,
  changeOrderStatusSchema,
  assignTechnicianSchema,
  equipoSchema,
  estadoOrderEnum,
  getOrderByIdSchema,
  listOrdersSchema,
  tipoEquipoEnum,
} from "./order.schema.js";

export type {
  ListOrdersInput,
  GetOrderByIdInput,
  UpdateOrderInput,
  ChangeOrderStatusInput,
  AssignTechnicianInput,
  anularOrdenInput,
  EquipoBase,
  TipoEquipo,
  EstadoOrder,
  CreateOrderInput,
} from "./order.schema.js";


// Payments Exports

export {
  createPaymentSchema,
  anularPagoSchema,
  getPagoByIdSchema,
  metodoPagoEnum,
} from "./payments.schema.js";

export type {
  CreatePaymentInput,
  AnularPagoInput,
  GetPagoByIdInput,
} from "./payments.schema.js";

// Branches Exports

export {
  createBranchSchema,
  updateBranchSchema,
  getBranchByIdSchema,
  listBranchesSchema,
  toggleBranchActiveSchema,
} from "./branches.schema.js";

export type {
  CreateBranchInput,
  UpdateBranchInput,
  GetBranchByIdInput,
  ListBranchesInput,
  ToggleBranchActiveInput,
} from "./branches.schema.js";

// Export Exports

export {
  estadoPagoEnum,
  exportOrdersSchema,
  exportPaymentsSchema,
  exportAccountingSchema,
} from "./export.schema.js";

export type {
  ExportOrdersInput,
  ExportPaymentsInput,
  ExportAccountingInput,
} from "./export.schema.js";
