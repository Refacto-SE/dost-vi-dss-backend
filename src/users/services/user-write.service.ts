import { Injectable } from "@nestjs/common";
import { Role, UserStatus } from "@/generated/prisma/enums";
import { UserAdminAccountService } from "@/users/services/user-admin-account.service";
import { UserProfileService } from "@/users/services/user-profile.service";

@Injectable()
export class UserWriteService {
  constructor(
    private readonly userAdminAccountService: UserAdminAccountService,
    private readonly userProfileService: UserProfileService,
  ) {}

  async createUser(
    name: string,
    email: string,
    password: string,
    role: Role,
    office: string,
    position: string,
  ) {
    return this.userAdminAccountService.createUser(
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
    return this.userAdminAccountService.adminAddUser(
      name,
      email,
      role,
      office,
      position,
    );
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
    return this.userProfileService.update(id, data);
  }

  async completeTour(userId: string) {
    return this.userProfileService.completeTour(userId);
  }

  async changeProfileInfo(
    userId: string,
    newName?: string,
    newOffice?: string,
    newPosition?: string,
  ) {
    return this.userProfileService.changeProfileInfo(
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
    return this.userProfileService.changePassword(
      userId,
      currentPassword,
      newPassword,
    );
  }

  async updateUserStatus(userId: string, updatedStatus: UserStatus) {
    return this.userAdminAccountService.updateUserStatus(userId, updatedStatus);
  }

  async removeUser(userId: string) {
    return this.userAdminAccountService.removeUser(userId);
  }

  async resendTempPassword(userId: string) {
    return this.userAdminAccountService.resendTempPassword(userId);
  }
}
