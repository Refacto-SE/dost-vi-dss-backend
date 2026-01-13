import { Controller, Get, Req } from "@nestjs/common";
import { AdminService } from "./admin.service";
import type { Request } from "express";
import { Roles } from "../auth/decorator/roles.decorator";
@Controller("admin")
@Roles("ADMIN")
export class AdminController {
  constructor(private adminService: AdminService) {}

  @Get("users")
  getUsers(@Req() req: Request) {
    return req.user;
  }
}
