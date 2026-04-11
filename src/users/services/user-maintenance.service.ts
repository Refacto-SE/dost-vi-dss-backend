import { Injectable, Logger } from "@nestjs/common";
import { UserStatus } from "@/generated/prisma/enums";
import { UsersRepository } from "@/users/repositories";

@Injectable()
export class UserMaintenanceService {
  private readonly logger = new Logger(UserMaintenanceService.name);

  constructor(private readonly usersRepository: UsersRepository) {}

  async expireOverduePendingUsers() {
    const overdueUsers = await this.usersRepository.findOverduePendingUserIds();

    if (overdueUsers.length === 0) {
      return;
    }

    const overdueUserIds = overdueUsers.map((user) => user.id);

    const result = await this.usersRepository.updateUsersStatusByIds(
      overdueUserIds,
      UserStatus.EXPIRED,
    );

    await this.usersRepository.revokeActiveSessionsByUserIds(overdueUserIds);

    if (result.count > 0) {
      this.logger.log(
        `Auto-expired ${result.count} pending user account(s) with overdue temporary passwords.`,
      );
    }
  }
}
