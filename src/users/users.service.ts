import {
  ConflictException,
  Injectable,
  BadRequestException,
  InternalServerErrorException,
  Logger,
} from "@nestjs/common";
import { Role } from "@/generated/prisma/enums";
import { PrismaService } from "@/prisma/prisma.service";
import { NotFoundException } from "@nestjs/common";
import { AllUsersDto } from "@/users/dto";
import { Prisma } from "@/generated/prisma/client";
import {
  PaginatedResponseDto,
  PaginationParams,
} from "@/common/dto/pagination.dto";
import { MailService } from "@/users/mail/mail.service";
import { Cron, CronExpression } from "@nestjs/schedule";
import { UserPasswordService } from "@/users/user-password.service";
import { ROLES, USER_STATUS, UserStatusType } from "@/common/constants";

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mailService: MailService,
    private readonly userPasswordService: UserPasswordService,
  ) {}

  @Cron(CronExpression.EVERY_5_MINUTES)
  async expireOverduePendingUsers() {
    const result = await this.prisma.user.updateMany({
      where: {
        status: USER_STATUS.PENDING,
        password_must_change: true,
        password_change_deadline_at: {
          lt: new Date(),
        },
      },
      data: {
        status: USER_STATUS.EXPIRED,
        refresh_token: null,
      },
    });

    if (result.count > 0) {
      this.logger.log(
        `Auto-expired ${result.count} pending user account(s) with overdue temporary passwords.`,
      );
    }
  }

  private async createUserRecord(
    name: string,
    email: string,
    password: string,
    role: Role,
    office: string,
    position: string,
  ) {
    const existingUser = await this.findOneByEmail(email);
    if (existingUser) {
      throw new ConflictException("Email already in use");
    }

    const hashedPassword =
      await this.userPasswordService.hashPassword(password);

    return this.prisma.user.create({
      data: {
        name,
        email,
        password_hash: hashedPassword,
        role,
        status: USER_STATUS.ACTIVE,
        office,
        position,
      },
    });
  }

  async createUser(
    name: string,
    email: string,
    password: string,
    role: Role,
    office: string,
    position: string,
  ) {
    return this.createUserRecord(name, email, password, role, office, position);
  }

  async adminAddUser(
    name: string,
    email: string,
    role: Role,
    office: string,
    position: string,
  ) {
    const existingUser = await this.findOneByEmail(email);
    if (existingUser) {
      throw new ConflictException("Email already in use");
    }

    const {
      temporaryPassword,
      passwordHash,
      passwordChangeDeadlineAt,
      issuedAt,
    } = await this.userPasswordService.createTemporaryPasswordData();

    const user = await this.prisma.user.create({
      data: {
        name,
        email,
        password_hash: passwordHash,
        password_must_change: true,
        temporary_password_issued_at: issuedAt,
        password_change_deadline_at: passwordChangeDeadlineAt,
        role,
        status: USER_STATUS.PENDING,
        office,
        position,
      },
    });

    try {
      await this.mailService.sendTemporaryPasswordEmail(
        email,
        temporaryPassword,
        passwordChangeDeadlineAt,
        false,
      );
    } catch (error) {
      this.logger.error(
        `Failed to send temporary password email for ${email}; rolling back user creation.`,
        error instanceof Error ? error.stack : undefined,
      );

      try {
        await this.prisma.user.delete({
          where: { id: user.id },
        });
      } catch (rollbackError) {
        this.logger.error(
          `Rollback failed for user ${user.id} after email delivery failure.`,
          rollbackError instanceof Error ? rollbackError.stack : undefined,
        );
      }

      throw new InternalServerErrorException(
        "Failed to send temporary password email. User creation has been rolled back.",
      );
    }

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
      office: user.office,
      position: user.position,
    };
  }

  // FIND BY EMAIL
  async findOneByEmail(email: string) {
    return await this.prisma.user.findUnique({
      where: { email },
    });
  }

  // FIND BY ID
  async findOneById(id: string) {
    return this.prisma.user.findUnique({
      where: { id },
    });
  }

  // UPDATE USER
  async update(
    id: string,
    data: Partial<{
      name: string;
      password_hash: string;
      refresh_token: string | null;
      password_must_change: boolean;
      password_change_deadline_at: Date | null;
      temporary_password_issued_at: Date | null;
    }>,
  ) {
    const user = await this.prisma.user.findUnique({ where: { id } });

    if (!user) {
      throw new NotFoundException(`User with id ${id} not found`);
    }

    return this.prisma.user.update({
      where: { id },
      data,
    });
  }

  async getProfileInfo(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        name: true,
        email: true,
        office: true,
        position: true,
      },
    });

    if (!user) {
      throw new NotFoundException("User not found");
    }

    return user;
  }

  async changeProfileInfo(
    userId: string,
    newName?: string,
    newOffice?: string,
    newPosition?: string,
  ) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException("User not found");
    }

    const updateData: Prisma.UserUpdateInput = {};

    if (newName !== undefined && newName !== user.name) {
      updateData.name = newName;
    }

    if (newOffice !== undefined && newOffice !== user.office) {
      updateData.office = newOffice;
    }

    if (newPosition !== undefined && newPosition !== user.position) {
      updateData.position = newPosition;
    }

    if (Object.keys(updateData).length === 0) {
      throw new BadRequestException("No fields were changed");
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: updateData,
    });
  }

  /**
   * Delegates password change to UserPasswordService.
   */
  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
  ) {
    return this.userPasswordService.changePassword(
      userId,
      currentPassword,
      newPassword,
    );
  }

  async getUsersSummary() {
    const [totalUsers, totalAdministrators, totalEvaluators, totalEvaluations] =
      await Promise.all([
        this.prisma.user.count(),
        this.prisma.user.count({ where: { role: ROLES.ADMIN } }),
        this.prisma.user.count({ where: { role: ROLES.EVALUATOR } }),
        this.prisma.metaEvaluation.count(),
      ]);
    return {
      total_users: totalUsers,
      total_administrators: totalAdministrators,
      total_evaluators: totalEvaluators,
      total_evaluations: totalEvaluations,
    };
  }

  async getAllUsers(
    pagination: PaginationParams,
    search?: string,
  ): Promise<PaginatedResponseDto<AllUsersDto>> {
    const page = pagination.page ?? 1;
    const limit = pagination.limit ?? 5;

    const skip = (page - 1) * limit;

    const query = search?.trim();

    const where: Prisma.UserWhereInput = {
      role: { in: [ROLES.ADMIN, ROLES.EVALUATOR] },

      ...(query && {
        OR: [
          {
            name: {
              contains: query,
              mode: Prisma.QueryMode.insensitive,
            },
          },
          {
            email: {
              contains: query,
              mode: Prisma.QueryMode.insensitive,
            },
          },
        ],
      }),
    };

    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        skip,
        take: limit,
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
      }),

      this.prisma.user.count({
        where,
      }),
    ]);

    const evaluatorIds = users.map((user) => user.id);

    const evaluationCounts =
      evaluatorIds.length === 0
        ? []
        : await this.prisma.$queryRaw<
            { evaluator_id: string; count: bigint }[]
          >(
            Prisma.sql`
          SELECT e.evaluator_id, COUNT(DISTINCT me.id) AS count
          FROM evaluation e
          JOIN project_section ps ON e.project_section_id = ps.id
          JOIN meta_evaluation me ON ps.project_id = me.project_id
          WHERE e.evaluator_id IN (${Prisma.join(evaluatorIds)})
          GROUP BY e.evaluator_id
        `,
          );

    const countMap = new Map(
      evaluationCounts.map((e) => [e.evaluator_id, Number(e.count)]),
    );

    const data = users.map((user) => ({
      ...user,
      evaluation_count: countMap.get(user.id) ?? 0,
      created_at: user.created_at.toISOString(),
    }));

    const pageCount = Math.ceil(total / limit);

    return {
      data,
      meta: {
        page,
        limit,
        itemCount: data.length,
        totalCount: total,
        pageCount,
        hasPreviousPage: page > 1,
        hasNextPage: page < pageCount,
      },
    };
  }

  async updateUserStatus(userId: string, updatedStatus: UserStatusType) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
      },
    });

    if (!user) {
      throw new NotFoundException("User not found");
    }

    if (user.status === updatedStatus) {
      return user;
    }

    const updateData: Prisma.UserUpdateInput = { status: updatedStatus };

    // Only clear refresh token when deactivating
    if (updatedStatus === USER_STATUS.DEACTIVATED) {
      updateData.refresh_token = null;
    }

    return this.prisma.user.update({
      where: { id: userId },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
      },
    });
  }

  async removeUser(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException("User not found");
    }

    await this.prisma.user.delete({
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

  /**
   * Delegates temporary password resend to UserPasswordService.
   */
  async resendTempPassword(userId: string) {
    return this.userPasswordService.resendTempPassword(userId);
  }
}
