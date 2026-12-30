import type { ServiceContext } from "../types.js";
import { CreateBranchService } from "./create.service.js";
import { ListBranchesService } from "./list.service.js";
import { GetBranchByIdService } from "./getById.service.js";
import { UpdateBranchService } from "./update.service.js";
import { ToggleBranchActiveService } from "./toggleActive.service.js";

export class BranchServices {
  readonly create: CreateBranchService;
  readonly list: ListBranchesService;
  readonly getById: GetBranchByIdService;
  readonly update: UpdateBranchService;
  readonly toggleActive: ToggleBranchActiveService;

  constructor(ctx: ServiceContext) {
    this.create = new CreateBranchService(ctx.db);
    this.list = new ListBranchesService(ctx.db);
    this.getById = new GetBranchByIdService(ctx.db);
    this.update = new UpdateBranchService(ctx.db);
    this.toggleActive = new ToggleBranchActiveService(ctx.db);
  }
}
