import type { ServiceContext } from "../types.js";
import { RegisterService } from "./register.service.js";
import { LoginService } from "./login.service.js";
import { UpdateUserService } from "./updateUser.service.js";
import { ToggleUserActiveService } from "./toggleUserActive.service.js";

export class AuthServices {
  readonly register: RegisterService;
  readonly login: LoginService;
  readonly updateUser: UpdateUserService;
  readonly toggleUserActive: ToggleUserActiveService;

  constructor(ctx: ServiceContext) {
    this.register = new RegisterService(ctx.db);
    this.login = new LoginService(ctx.db, ctx.req, ctx.res);
    this.updateUser = new UpdateUserService(ctx.db);
    this.toggleUserActive = new ToggleUserActiveService(ctx.db);
  }
}
