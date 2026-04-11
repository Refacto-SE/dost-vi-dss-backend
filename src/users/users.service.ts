import { Injectable } from "@nestjs/common";
import { Cron, CronExpression } from "@nestjs/schedule";
import { Role, UserStatus } from "@/generated/prisma/enums";
import { AllUsersDto } from "@/users/dto";
import {
  PaginatedResponseDto,
  PaginationParams,
} from "@/common/dto/pagination.dto";
import {
  UserMaintenanceService,
  UserReadService,
  UserWriteService,
} from "@/users/services";

@Injectable()
export class UsersService {
  constructor(
    private readonly userReadService: UserReadService,
    private readonly userWriteService: UserWriteService,
    private readonly userMaintenanceService: UserMaintenanceService,
  ) {}

  @Cron(CronExpression.EVERY_5_MINUTES)
  async expireOverduePendingUsers() {
    return this.userMaintenanceService.expireOverduePendingUsers();
  }

  async createUser(
    name: string,
    email: string,
    password: string,
    role: Role,
    office: string,
    position: string,
  ) {
    return this.userWriteService.createUser(
      name,
      email,
      password,
      role,
      office,
      position,
    );
  }

  async adminAddUser(
    name: string,
    email: string,
    role: Role,
    office: string,
    position: string,
  ) {
    return this.userWriteService.adminAddUser(
      name,
      email,
      role,
      office,
      position,
    );
  }

  async findOneByEmail(email: string) {
    return this.userReadService.findOneByEmail(email);
  }

  async findOneById(id: string) {
    return this.userReadService.findOneById(id);
  }

  async update(
    id: string,
    data: Partial<{
      name: string;
      password_hash: string;
      password_must_change: boolean;
      is_first_login: boolean;
      password_change_deadline_at: Date | null;
      temporary_password_issued_at: Date | null;
    }>,
  ) {
    return this.userWriteService.update(id, data);
  }

  async getProfileInfo(userId: string) {
    return this.userReadService.getProfileInfo(userId);
  }

  async completeTour(userId: string) {
    return this.userWriteService.completeTour(userId);
  }

  async changeProfileInfo(
    userId: string,
    newName?: string,
    newOffice?: string,
    newPosition?: string,
  ) {
    return this.userWriteService.changeProfileInfo(
      userId,
      newName,
      newOffice,
      newPosition,
    );
  }

  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
  ) {
    return this.userWriteService.changePassword(
      userId,
      currentPassword,
      newPassword,
    );
  }

  async getUsersSummary() {
    return this.userReadService.getUsersSummary();
  }

  async getAllUsers(
    pagination: PaginationParams,
    search?: string,
  ): Promise<PaginatedResponseDto<AllUsersDto>> {
    return this.userReadService.getAllUsers(pagination, search);
  }

  async updateUserStatus(userId: string, updatedStatus: UserStatus) {
    return this.userWriteService.updateUserStatus(userId, updatedStatus);
  }

  async removeUser(userId: string) {
    return this.userWriteService.removeUser(userId);
  }

  async resendTempPassword(userId: string) {
    return this.userWriteService.resendTempPassword(userId);
  }
}
