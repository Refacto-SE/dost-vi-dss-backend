import { Injectable } from "@nestjs/common";
import { Prisma } from "@/generated/prisma/client";
import { Role, UserStatus } from "@/generated/prisma/enums";
import { PrismaService } from "@/prisma/prisma.service";

@Injectable()
export class UsersRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findOverduePendingUserIds() {
    return this.prisma.user.findMany({
      where: {
        status: UserStatus.PENDING,
        password_must_change: true,
        password_change_deadline_at: {
          lt: new Date(),
        },
      },
      select: { id: true },
    });
  }

  async updateUsersStatusByIds(userIds: string[], status: UserStatus) {
    return this.prisma.user.updateMany({
      where: {
        id: { in: userIds },
        status: UserStatus.PENDING,
        password_must_change: true,
        password_change_deadline_at: {
          lt: new Date(),
        },
      },
      data: {
        status,
      },
    });
  }

  async revokeActiveSessionsByUserIds(userIds: string[]) {
    return this.prisma.userSession.updateMany({
      where: {
        user_id: { in: userIds },
        revoked_at: null,
      },
      data: {
        revoked_at: new Date(),
      },
    });
  }

  async revokeActiveSessionsByUserId(userId: string) {
    return this.prisma.userSession.updateMany({
      where: {
        user_id: userId,
        revoked_at: null,
      },
      data: {
        revoked_at: new Date(),
      },
    });
  }

  async executeDeactivationWithSessionRevoke(userId: string) {
    return this.prisma.$transaction(async (tx) => {
      await tx.userSession.updateMany({
        where: {
          user_id: userId,
          revoked_at: null,
        },
        data: {
          revoked_at: new Date(),
        },
      });

      return tx.user.update({
        where: { id: userId },
        data: { status: UserStatus.DEACTIVATED },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          status: true,
        },
      });
    });
  }

  async findOneByEmail(email: string) {
    return this.prisma.user.findUnique({
      where: { email },
    });
  }

  async findOneById(id: string) {
    return this.prisma.user.findUnique({
      where: { id },
    });
  }

  async createUser(data: Prisma.UserCreateInput) {
    return this.prisma.user.create({
      data,
    });
  }

  async deleteUserById(id: string) {
    return this.prisma.user.delete({
      where: { id },
    });
  }

  async updateUserById(id: string, data: Prisma.UserUpdateInput) {
    return this.prisma.user.update({
      where: { id },
      data,
    });
  }

  async findUserProfileInfoById(userId: string) {
    return this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        name: true,
        email: true,
        office: true,
        position: true,
        is_first_login: true,
      },
    });
  }

  async findUserTourInfoById(userId: string) {
    return this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, is_first_login: true },
    });
  }

  async countAllUsers() {
    return this.prisma.user.count();
  }

  async countUsersByRole(role: Role) {
    return this.prisma.user.count({ where: { role } });
  }

  async countMetaEvaluations() {
    return this.prisma.metaEvaluation.count();
  }

  async findUsersForManagement(
    where: Prisma.UserWhereInput,
    skip: number,
    take: number,
  ) {
    return this.prisma.user.findMany({
      where,
      skip,
      take,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        created_at: true,
        office: true,
        position: true,
      },
      orderBy: {
        created_at: "desc",
      },
    });
  }

  async countUsersForManagement(where: Prisma.UserWhereInput) {
    return this.prisma.user.count({
      where,
    });
  }

  async getDistinctEvaluationCountsByEvaluatorIds(evaluatorIds: string[]) {
    if (evaluatorIds.length === 0) {
      return [];
    }

    return this.prisma.$queryRaw<{ evaluator_id: string; count: bigint }[]>(
      Prisma.sql`
        SELECT e.evaluator_id, COUNT(DISTINCT me.id) AS count
        FROM evaluation e
        JOIN project_section ps ON e.project_section_id = ps.id
        JOIN meta_evaluation me ON ps.project_id = me.project_id
        WHERE e.evaluator_id IN (${Prisma.join(evaluatorIds)})
        GROUP BY e.evaluator_id
      `,
    );
  }

  async findStatusViewById(userId: string) {
    return this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
      },
    });
  }

  async updateStatusViewById(userId: string, status: UserStatus) {
    return this.prisma.user.update({
      where: { id: userId },
      data: { status },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
      },
    });
  }

  async deleteUserWithStatusViewById(userId: string) {
    return this.prisma.user.delete({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
      },
    });
  }
}
