import { Controller, Get } from "@nestjs/common";
import { UsersService } from "@/users/users.service";
import { Roles } from "@/auth/decorator/roles.decorator";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from "@nestjs/swagger";

@ApiTags("users")
@ApiBearerAuth("JWT-auth")
@Controller({ path: "users", version: "1" })
export class UsersController {
  constructor(private adminService: UsersService) {}

  @Roles("ADMIN")
  @Get("/admin/all")
  @ApiOperation({ summary: "List all users (admin only)" })
  @ApiResponse({ status: 200, description: "Users retrieved" })
  @ApiResponse({
    status: 401,
    description: "Unauthorized - missing or invalid JWT token",
  })
  @ApiResponse({ status: 403, description: "Forbidden - requires ADMIN role" })
  getUsers() {
    return this.adminService.getUsers();
  }
}
