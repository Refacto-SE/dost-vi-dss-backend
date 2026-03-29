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
import { Request } from "express";
import { User } from "@/generated/prisma/client";
import { UsersDocs } from "@/users/docs/users.docs";
import { ResponseMessage } from "@/common/decorators/response-message.decorator";
import { CreateUserDto } from "@/users/dto";
import { PaginationParams } from "@/common/dto/pagination.dto";
import { AllowTempPasswordToken } from "@/auth/decorator/allow-temp-password-token.decorator";

@ApiTags("users")
@ApiBearerAuth("JWT-auth")
@Controller({ path: "users", version: "1" })
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Roles("ADMIN", "EVALUATOR")
  @Get("profile-info")
  @UsersDocs.getProfileInfo()
  @ResponseMessage("Profile information retrieved successfully")
  getProfileInfo(@Req() req: Request) {
    return this.usersService.getProfileInfo((req.user as User).id);
  }

  @Roles("ADMIN", "EVALUATOR")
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

  @Roles("ADMIN", "EVALUATOR")
  @Patch("change-password")
  @AllowTempPasswordToken()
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
  @Get("summary")
  @UsersDocs.getSummary()
  @ResponseMessage("Users summary retrieved successfully")
  getUsersSummary() {
    return this.usersService.getUsersSummary();
  }

  @Roles("ADMIN")
  @Get("all")
  @UsersDocs.getAllUsers()
  @ResponseMessage("Users retrieved successfully")
  getAllUsers(@Query() query: GetUsersQueryDto) {
    const { page, limit, search } = query;
    const pagination: PaginationParams = { page, limit };

    return this.usersService.getAllUsers(pagination, search);
  }

  @Roles("ADMIN")
  @Post("new")
  @UsersDocs.addNewUser()
  @ResponseMessage("User created successfully")
  addNewUser(@Body() dto: CreateUserDto) {
    const { name, email, role, office, position } = dto;
    return this.usersService.adminAddUser(name, email, role, office, position);
  }

  @Roles("ADMIN")
  @Patch(":userId/status")
  @UsersDocs.updateStatus()
  @ResponseMessage("User status updated successfully")
  updateUserStatus(
    @Param("userId") userId: string,
    @Body() dto: UpdateUserStatusDto,
  ) {
    return this.usersService.updateUserStatus(userId, dto.status);
  }

  @Roles("ADMIN")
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

  @Roles("ADMIN")
  @Patch(":userId/resend-temp-password")
  @UsersDocs.resendTempPassword()
  @ResponseMessage("Temporary password resent successfully")
  resendTempPassword(@Param("userId") userId: string) {
    return this.usersService.resendTempPassword(userId);
  }
}
