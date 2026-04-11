import {
  ConflictException,
  Injectable,
  BadRequestException,
  UnauthorizedException,
  InternalServerErrorException,
  Logger,
} from "@nestjs/common";
import * as bcrypt from "bcrypt";
import { randomInt } from "crypto";
import { Role, UserStatus } from "@/generated/prisma/enums";
import { PrismaService } from "@/prisma/prisma.service";
import { NotFoundException } from "@nestjs/common";
import { AllUsersDto } from "@/users/dto";
import { Prisma } from "@/generated/prisma/client";
import {
  PaginatedResponseDto,
  PaginationParams,
} from "@/common/dto/pagination.dto";
import { MailService } from "@/users/mail/mail.service";
import { TEMP_PASSWORD_DEADLINE_HOURS } from "@/users/constants/temp-password-deadline.constants";
import { Cron, CronExpression } from "@nestjs/schedule";

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mailService: MailService,
  ) {}

  @Cron(CronExpression.EVERY_5_MINUTES)
  async expireOverduePendingUsers() {
    const overdueUsers = await this.prisma.user.findMany({
      where: {
        status: UserStatus.PENDING,
        password_must_change: true,
        password_change_deadline_at: {
          lt: new Date(),
        },
      },
      select: { id: true },
    });

    if (overdueUsers.length === 0) {
      return;
    }

    const overdueUserIds = overdueUsers.map((user) => user.id);

    const result = await this.prisma.user.updateMany({
      where: {
        id: { in: overdueUserIds },
      },
      data: {
        status: UserStatus.EXPIRED,
      },
    });

    await this.prisma.userSession.updateMany({
      where: {
        user_id: { in: overdueUserIds },
        revoked_at: null,
      },
      data: {
        revoked_at: new Date(),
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

    const hashedPassword = await bcrypt.hash(password, 10);

    return this.prisma.user.create({
      data: {
        name,
        email,
        password_hash: hashedPassword,
        role,
        status: UserStatus.ACTIVE,
        office,
        position,
      },
    });
  }

  private generateTemporaryPassword(length: number = 12) {
    const uppercase = "ABCDEFGHJKLMNPQRSTUVWXYZ";
    const lowercase = "abcdefghijkmnopqrstuvwxyz";
    const numbers = "23456789";
    const symbols = "!@#$%^&*";
    const allChars = `${uppercase}${lowercase}${numbers}${symbols}`;

    const requiredChars = [
      uppercase[randomInt(uppercase.length)],
      lowercase[randomInt(lowercase.length)],
      numbers[randomInt(numbers.length)],
      symbols[randomInt(symbols.length)],
    ];

    const remaining = Array.from({ length: Math.max(length - 4, 0) }, () => {
      return allChars[randomInt(allChars.length)];
    });

    const passwordChars = [...requiredChars, ...remaining];

    for (let i = passwordChars.length - 1; i > 0; i -= 1) {
      const j = randomInt(i + 1);
      [passwordChars[i], passwordChars[j]] = [
        passwordChars[j],
        passwordChars[i],
      ];
    }

    return passwordChars.join("");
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
    const temporaryPassword = this.generateTemporaryPassword();
    const passwordChangeDeadlineAt = new Date(
      Date.now() + TEMP_PASSWORD_DEADLINE_HOURS * 60 * 60 * 1000,
    );

    const user = await this.prisma.user.create({
      data: {
        name,
        email,
        password_hash: await bcrypt.hash(temporaryPassword, 10),
        password_must_change: true,
        temporary_password_issued_at: new Date(),
        password_change_deadline_at: passwordChangeDeadlineAt,
        role,
        status: UserStatus.PENDING,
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
      password_must_change: boolean;
      is_first_login: boolean;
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
        is_first_login: true,
      },
    });

    if (!user) {
      throw new NotFoundException("User not found");
    }

    return user;
  }

  async completeTour(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, is_first_login: true },
    });

    if (!user) {
      throw new NotFoundException("User not found");
    }

    if (!user.is_first_login) {
      return;
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: {
        is_first_login: false,
      },
    });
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

  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
  ) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException("User not found");
    }

    if (currentPassword === newPassword) {
      throw new BadRequestException(
        "New password must be different from the current password",
      );
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password_hash);

    if (!isMatch) {
      throw new UnauthorizedException("Current password is incorrect");
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    const updateData: Prisma.UserUpdateInput = {
      password_hash: hashedPassword,
      password_must_change: false,
      password_change_deadline_at: null,
      temporary_password_issued_at: null,
    };

    if (user.status === UserStatus.PENDING) {
      updateData.status = UserStatus.ACTIVE;
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: updateData,
    });
  }

  async getUsersSummary() {
    const [totalUsers, totalAdministrators, totalEvaluators, totalEvaluations] =
      await Promise.all([
        this.prisma.user.count(),
        this.prisma.user.count({ where: { role: "ADMIN" } }),
        this.prisma.user.count({ where: { role: "EVALUATOR" } }),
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
      role: { in: ["ADMIN", "EVALUATOR"] },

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

  async updateUserStatus(userId: string, updatedStatus: UserStatus) {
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

    if (updatedStatus === UserStatus.DEACTIVATED) {
      await this.prisma.userSession.updateMany({
        where: {
          user_id: userId,
          revoked_at: null,
        },
        data: {
          revoked_at: new Date(),
        },
      });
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

  async resendTempPassword(userId: string) {
    let user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException("User not found");
    }

    const now = new Date();
    const isPendingButAlreadyExpired =
      user.status === UserStatus.PENDING &&
      user.password_must_change &&
      user.password_change_deadline_at != null &&
      user.password_change_deadline_at < now;

    if (isPendingButAlreadyExpired) {
      user = await this.prisma.user.update({
        where: { id: userId },
        data: { status: UserStatus.EXPIRED },
      });
    }

    if (user.status !== UserStatus.EXPIRED) {
      throw new BadRequestException(
        "User is not eligible for temporary password resend",
      );
    }
    const temporaryPassword = this.generateTemporaryPassword();
    const passwordHash = await bcrypt.hash(temporaryPassword, 10);
    const issuedAt = new Date();
    const passwordChangeDeadlineAt = new Date(
      Date.now() + TEMP_PASSWORD_DEADLINE_HOURS * 60 * 60 * 1000,
    );

    const previousState = {
      password_hash: user.password_hash,
      password_must_change: user.password_must_change,
      temporary_password_issued_at: user.temporary_password_issued_at,
      password_change_deadline_at: user.password_change_deadline_at,
      status: user.status,
    };

    await this.prisma.user.update({
      where: { id: userId },
      data: {
        password_hash: passwordHash,
        password_must_change: true,
        temporary_password_issued_at: issuedAt,
        password_change_deadline_at: passwordChangeDeadlineAt,
        status: UserStatus.PENDING,
      },
    });

    await this.prisma.userSession.updateMany({
      where: {
        user_id: userId,
        revoked_at: null,
      },
      data: {
        revoked_at: new Date(),
      },
    });

    try {
      await this.mailService.sendTemporaryPasswordEmail(
        user.email,
        temporaryPassword,
        passwordChangeDeadlineAt,
        true,
      );
    } catch (error) {
      // Compensating rollback to keep account EXPIRED when email fails
      console.error("Failed to send temporary password email:", error);
      await this.prisma.user.update({
        where: { id: userId },
        data: previousState,
      });

      throw new InternalServerErrorException(
        "Failed to send temporary password email. Account remains expired.",
      );
    }
  }
}
