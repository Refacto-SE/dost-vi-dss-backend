import {
  Body,
  Controller,
  Delete,
  Get,
  Patch,
  Body,
  Req,
  Param,
  Patch,
} from "@nestjs/common";
import { UsersService } from "@/users/users.service";
import { Roles } from "@/auth/decorator/roles.decorator";
import { ApiTags, ApiBearerAuth } from "@nestjs/swagger";
import { UsersDocs } from "@/users/docs/users.docs";
import { ResponseMessage } from "@/common/decorators/response-message.decorator";
import { ChangePasswordDto, ChangeProfileInfoDto } from "@/users/dto";
import { Request } from "express";
import { User } from "@/generated/prisma/client";
import { UserStatus } from "@/generated/prisma/enums";

@ApiTags("users")
@ApiBearerAuth("JWT-auth")
@Controller({ path: "users", version: "1" })
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Roles("ADMIN", "EVALUATOR")
  @Patch("change-profile-info")
  @UsersDocs.changeProfileInfo()
  @ResponseMessage("Profile updated successfully")
  changeProfileInfo(@Req() req: Request, @Body() dto: ChangeProfileInfoDto) {
    return this.usersService.changeProfileInfo(
      (req.user as User).id,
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
  changePassword(@Req() req: Request, @Body() dto: ChangePasswordDto) {
    return this.usersService.changePassword(
      (req.user as User).id,
      dto.current_password,
      dto.new_password,
    );
  }

  @Roles("ADMIN")
  @Get()
  getUsersSummary() {
    return this.adminService.getUsersSummary();
  }

  @Roles("ADMIN")
  @Get("/list")
  getUsersList() {
    return this.adminService.getUsers();
  }

  @Roles("ADMIN")
  @Patch("/:userId/status")
  updateUserStatus(
    @Param("userId") userId: string,
    @Body("status") status: UserStatus,
  ) {
    return this.adminService.updateUserStatus(userId, status);
  }

  @Roles("ADMIN")
  @Delete("/:userId/delete")
  removeUser(@Param("userId") userId: string) {
    return this.adminService.removeUser(userId);
  }

  @Roles("ADMIN")
  @Get("/admin/all")
  @UsersDocs.getAll()
  @ResponseMessage("Users list retrieved successfully")
  getUsers() {
    return this.usersService.getUsers();
  }
}
