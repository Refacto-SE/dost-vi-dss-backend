import { Injectable } from "@nestjs/common";
import { UsersManagementRepository } from "@/users/repositories";
import { UserStatus } from "@/generated/prisma/enums";

@Injectable()
export class UsersManagementService {
  constructor(private repo: UsersManagementRepository) {}

  async getUsersSummary() {
    return await this.repo.getUsersSummary();
  }

  async getAllUsers() {
    return await this.repo.getAllUsers();
  }

  async updateUserStatus(userId: string, updatedStatus: UserStatus) {
    return await this.repo.updateUserStatus(userId, updatedStatus);
  }

  async removeUser(userId: string) {
    return await this.repo.removeUser(userId);
  }
}
