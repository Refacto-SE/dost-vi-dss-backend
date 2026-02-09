import { Controller, Get, Patch, Body, Req } from "@nestjs/common";
import { UsersService } from "@/users/users.service";
import { Roles } from "@/auth/decorator/roles.decorator";
import { ApiTags, ApiBearerAuth } from "@nestjs/swagger";
import { UsersDocs } from "@/users/docs/users.docs";
import { ResponseMessage } from "@/common/decorators/response-message.decorator";
import { ChangePasswordDto, ChangeProfileInfo } from "@/users/dto";
import { AuthenticatedRequest } from "@/users/interface";

@ApiTags("users")
@ApiBearerAuth("JWT-auth")
@Controller({ path: "users", version: "1" })
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Roles("ADMIN", "EVALUATOR")
  @Patch("change-profile-info")
  @UsersDocs.changeProfileInfo()
  @ResponseMessage("Profile updated successfuly")
  changeProfileInfo(
    @Req() req: AuthenticatedRequest,
    @Body() dto: ChangeProfileInfo,
  ) {
    return this.usersService.changeProfileInfo(
      req.user.id,
      dto.new_name,
      dto.new_email,
      dto.new_department,
      dto.new_position,
    );
  }

  @Roles("ADMIN", "EVALUATOR")
  @Patch("change-password")
  @UsersDocs.changePassword()
  @ResponseMessage("Password updated successfully")
  changePassword(
    @Req() req: AuthenticatedRequest,
    @Body() dto: ChangePasswordDto,
  ) {
    return this.usersService.changePassword(
      req.user.id,
      dto.current_password,
      dto.new_password,
    );
  }

  @Roles("ADMIN")
  @Get("/admin/all")
  @UsersDocs.getAll()
  @ResponseMessage("Users list retrieved successfully")
  getUsers() {
    return this.usersService.getUsers();
  }
}
