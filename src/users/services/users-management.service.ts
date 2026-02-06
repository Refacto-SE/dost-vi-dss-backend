import { Injectable } from "@nestjs/common";
import { UsersManagementRepository } from "@/users/repositories";

@Injectable()
export class UsersManagementService {
  constructor(private repo: UsersManagementRepository) {}

  async getUsersSummary() {
    return await this.repo.getUsersSummary();
  }

  async getAllUsers() {
    return this.repo.getAllUsers();
  }
}
