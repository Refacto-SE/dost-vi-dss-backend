import {
  ConflictException,
  Injectable,
  BadRequestException,
} from "@nestjs/common";
import * as bcrypt from "bcrypt";
import { Role, UserStatus } from "@/generated/prisma/enums";
import { PrismaService } from "@/prisma/prisma.service";
import { NotFoundException } from "@nestjs/common";
import { ChangeProfileInfoDto } from "@/users/dto";
import { Prisma } from "@/generated/prisma/client";

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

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
    return await this.createUserRecord(
      name,
      email,
      password,
      role,
      office,
      position,
    );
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
      return { message: "No changes detected." };
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: updateData,
    });

    return { message: "Profile updated successfully" };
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
      throw new BadRequestException("Current password is incorrect");
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await this.prisma.user.update({
      where: { id: userId },
      data: { password_hash: hashedPassword },
    });

    return { message: "Password updated successfully" };
  }

  async getUsersSummary() {
    const [totalUsers, totalAdministrators, totalEvaluators, totalEvaluations] =
      await Promise.all([
        this.prisma.user.count(),
        this.prisma.user.count({ where: { role: "ADMIN" } }),
        this.prisma.user.count({ where: { role: "EVALUATOR" } }),
        this.prisma.evaluation.count(),
      ]);
    return {
      total_users: totalUsers,
      total_administrators: totalAdministrators,
      total_evaluators: totalEvaluators,
      total_evaluations: totalEvaluations,
    };
  }
  // async getAllUsers(search?: { name?: string; email?: string }) {
  //   const { name, email } = search || {};

  //   const users = await this.prisma.user.findMany({
  //     where: {
  //       role: { in: ["ADMIN", "EVALUATOR"] },
  //       ...(name ? { name: { contains: name, mode: "insensitive" } } : {}),
  //       ...(email ? { email: { contains: email, mode: "insensitive" } } : {}),
  //     },
  //     select: { id: true, name: true, email: true, role: true, status: true },
  //   });

  //   const evaluationCounts = await this.prisma.evaluation.groupBy({
  //     by: ["evaluator_id"],
  //     _count: { evaluator_id: true },
  //   });

  //   const countMap = new Map(
  //     evaluationCounts.map((e) => [e.evaluator_id, e._count.evaluator_id]),
  //   );

  //   return users.map((user) => ({
  //     ...user,
  //     evaluation_count: countMap.get(user.id) ?? 0,
  //   }));
  // }

  async getAllUsers(
    search?: { name?: string; email?: string },
    page: number = 1,
    limit: number = 10,
  ) {
    const { name, email } = search || {};

    const skip = (page - 1) * limit;

    const where: Prisma.UserWhereInput = {
      role: { in: ["ADMIN", "EVALUATOR"] },
      ...(name
        ? { name: { contains: name, mode: Prisma.QueryMode.insensitive } }
        : {}),
      ...(email
        ? { email: { contains: email, mode: Prisma.QueryMode.insensitive } }
        : {}),
    };

    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        skip,
        take: limit,
        select: { id: true, name: true, email: true, role: true, status: true },
        orderBy: { created_at: "desc" }, // optional but recommended
      }),
      this.prisma.user.count({
        where,
      }),
    ]);

    const evaluationCounts = await this.prisma.evaluation.groupBy({
      by: ["evaluator_id"],
      _count: { evaluator_id: true },
    });

    const countMap = new Map(
      evaluationCounts.map((e) => [e.evaluator_id, e._count.evaluator_id]),
    );

    const data = users.map((user) => ({
      ...user,
      evaluation_count: countMap.get(user.id) ?? 0,
    }));

    return {
      data,
      meta: {
        total,
        page,
        limit,
        total_pages: Math.ceil(total / limit),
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

    return this.prisma.user.update({
      where: { id: userId },
      data: { status: updatedStatus },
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
