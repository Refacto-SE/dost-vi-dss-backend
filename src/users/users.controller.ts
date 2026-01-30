import { Controller, Get } from "@nestjs/common";
import { UsersService } from "@/users/users.service";
import { Roles } from "@/auth/decorator/roles.decorator";
import { ApiTags, ApiBearerAuth } from "@nestjs/swagger";
import { UsersDocs } from "@/users/docs/users.docs";
import { ResponseMessage } from "@/common/decorators/response-message.decorator";

@ApiTags("users")
@ApiBearerAuth("JWT-auth")
@Controller({ path: "users", version: "1" })
export class UsersController {
  constructor(private adminService: UsersService) {}

  @Roles("ADMIN")
  @Get("/admin/all")
  @UsersDocs.getAll()
  @ResponseMessage("Users list retrieved successfully")
  getUsers() {
    return this.adminService.getUsers();
  }
}
