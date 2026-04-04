import {
  Body,
  Controller,
  Delete,
  Get,
  Patch,
  Req,
  Param,
  Post,
  Query,
  ForbiddenException,
} from "@nestjs/common";
import { UsersService } from "@/users/users.service";
import { Roles } from "@/auth/decorator/roles.decorator";
import { ApiTags, ApiBearerAuth } from "@nestjs/swagger";
import {
  ChangePasswordDto,
  ChangeProfileInfoDto,
  GetUsersQueryDto,
  UpdateUserStatusDto,
} from "@/users/dto";
import type { Request } from "express";
import { User } from "@/generated/prisma/client";
import { UsersDocs } from "@/users/docs/users.docs";
import { ResponseMessage } from "@/common/decorators/response-message.decorator";
import { CreateUserDto } from "@/users/dto";
import { PaginationParams } from "@/common/dto/pagination.dto";
import { EVALUATOR_AND_ADMIN, ADMIN_ONLY } from "@/common/constants";

@ApiTags("users")
@ApiBearerAuth("JWT-auth")
@Controller({ path: "users", version: "1" })
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Roles(...EVALUATOR_AND_ADMIN)
  @Get("profile-info")
  @UsersDocs.getProfileInfo()
  @ResponseMessage("Profile information retrieved successfully")
  getProfileInfo(@Req() req: Request) {
    return this.usersService.getProfileInfo((req.user as User).id);
  }

  @Roles(...EVALUATOR_AND_ADMIN)
  @Patch("change-profile-info")
  @UsersDocs.changeProfileInfo()
  @ResponseMessage("Profile updated successfully")
  changeProfileInfo(@Req() req: Request, @Body() dto: ChangeProfileInfoDto) {
    return this.usersService.changeProfileInfo(
      (req.user as User).id,
      dto.new_name,
      dto.new_office,
      dto.new_position,
    );
  }

  @Roles(...EVALUATOR_AND_ADMIN)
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

  @Roles(...ADMIN_ONLY)
  @Get("summary")
  @UsersDocs.getSummary()
  @ResponseMessage("Users summary retrieved successfully")
  getUsersSummary() {
    return this.usersService.getUsersSummary();
  }

  @Roles(...ADMIN_ONLY)
  @Get("all")
  @UsersDocs.getAllUsers()
  @ResponseMessage("Users retrieved successfully")
  getAllUsers(@Query() query: GetUsersQueryDto) {
    const { page, limit, search } = query;
    const pagination: PaginationParams = { page, limit };

    return this.usersService.getAllUsers(pagination, search);
  }

  @Roles(...ADMIN_ONLY)
  @Post("new")
  @UsersDocs.addNewUser()
  @ResponseMessage("User created successfully")
  addNewUser(@Body() dto: CreateUserDto) {
    const { name, email, role, office, position } = dto;
    return this.usersService.adminAddUser(name, email, role, office, position);
  }

  @Roles(...ADMIN_ONLY)
  @Patch(":userId/status")
  @UsersDocs.updateStatus()
  @ResponseMessage("User status updated successfully")
  updateUserStatus(
    @Param("userId") userId: string,
    @Body() dto: UpdateUserStatusDto,
  ) {
    return this.usersService.updateUserStatus(userId, dto.status);
  }

  @Roles(...ADMIN_ONLY)
  @Delete(":userId/delete")
  @UsersDocs.removeUser()
  @ResponseMessage("User deleted successfully")
  removeUser(@Param("userId") userId: string, @Req() req: Request) {
    const currentUser = req.user as User;

    if (currentUser.id === userId) {
      throw new ForbiddenException("You cannot delete your own account");
    }

    return this.usersService.removeUser(userId);
  }

  @Roles(...ADMIN_ONLY)
  @Patch(":userId/resend-temp-password")
  @UsersDocs.resendTempPassword()
  @ResponseMessage("Temporary password resent successfully")
  resendTempPassword(@Param("userId") userId: string) {
    return this.usersService.resendTempPassword(userId);
  }
}
