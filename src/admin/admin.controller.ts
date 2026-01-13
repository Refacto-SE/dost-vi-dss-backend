import { Controller, Get } from "@nestjs/common";
import { AdminService } from "./admin.service";
import { Roles } from "../auth/decorator/roles.decorator";

@Controller("admin")
@Roles("ADMIN")
export class AdminController {
  constructor(private adminService: AdminService) {}

  @Get("users")
  getUsers() {
    return this.adminService.getUsers();
  }
}
