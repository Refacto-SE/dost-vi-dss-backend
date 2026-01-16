import { Controller } from "@nestjs/common";
import { Get } from "@nestjs/common";
import { UsersService } from "./users.service";
import { Roles } from "../auth/decorator/roles.decorator";

@Controller({ path: "users", version: "1" })
export class UsersController {
  constructor(private adminService: UsersService) {}

  @Roles("ADMIN")
  @Get("/admin/all")
  getUsers() {
    return this.adminService.getUsers();
  }
}
