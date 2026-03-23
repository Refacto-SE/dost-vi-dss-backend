import {
  ConflictException,
  Injectable,
  BadRequestException,
  UnauthorizedException,
} from "@nestjs/common";
import * as bcrypt from "bcrypt";
import { Role, UserStatus } from "@/generated/prisma/enums";
import { PrismaService } from "@/prisma/prisma.service";
import { NotFoundException } from "@nestjs/common";
import { AllUsersDto } from "@/users/dto";
import { Prisma } from "@/generated/prisma/client";
import {
  PaginatedResponseDto,
  PaginationParams,
} from "@/common/dto/pagination.dto";
import { generateToken, hashToken } from "@/users/utils/token";
import { MailService } from "./mail/mail.service";

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mailService: MailService,
  ) {}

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
    password: string,
    role: Role,
    office: string,
    position: string,
  ) {
    // ✅ Generate token
    const rawToken = generateToken();
    const hashedToken = hashToken(rawToken);

    // ✅ Create user WITH verification fields
    const user = await this.prisma.user.create({
      data: {
        name,
        email,
        password_hash: await bcrypt.hash(password, 10),
        role,
        status: UserStatus.ACTIVE,
        office,
        position,

        isVerified: false,
        verificationToken: hashedToken,
        verificationTokenExpiresAt: new Date(Date.now() + 1000 * 60 * 60), // 1 hour
      },
    });

    // ✅ Send email (VERY IMPORTANT: use raw token)
    await this.mailService.sendVerificationEmail(email, rawToken);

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

  async verifyEmailToken(token: string) {
    const hashedToken = hashToken(token);

    const user = (await this.prisma.user.findFirst({
      where: { verificationToken: hashedToken },
      select: {
        id: true,
        email: true,
        isVerified: true,
        verificationTokenExpiresAt: true,
      },
    })) as {
      id: string;
      email: string;
      isVerified: boolean;
      verificationTokenExpiresAt: Date | null;
    } | null;

    if (!user) {
      throw new BadRequestException("Invalid token");
    }

    if (user.isVerified) {
      return {
        message: "Email already verified",
      };
    }

    const tokenExpiresAt = user.verificationTokenExpiresAt;

    if (!tokenExpiresAt || tokenExpiresAt.getTime() < Date.now()) {
      throw new BadRequestException("Token expired");
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        isVerified: true,
        verificationToken: null,
        verificationTokenExpiresAt: null,
      },
    });

    return {
      message: "Email verified successfully",
      email: user.email,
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

    await this.prisma.user.update({
      where: { id: userId },
      data: { password_hash: hashedPassword },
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

    // Only clear refresh token when deactivating
    if (updatedStatus === UserStatus.DEACTIVATED) {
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
}
