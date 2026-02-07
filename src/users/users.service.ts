import {
  ConflictException,
  Injectable,
  BadRequestException,
} from "@nestjs/common";
import * as bcrypt from "bcrypt";
import { Role, UserStatus } from "@/generated/prisma/enums";
import { PrismaService } from "@/prisma/prisma.service";
import { NotFoundException } from "@nestjs/common";

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async createUser(name: string, email: string, password: string, role: Role) {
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
      },
    });
  }

  async getUsers() {
    return await this.prisma.user.findMany({
      select: { id: true, name: true, email: true, role: true, status: true },
    });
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

  async changeProfileInfo(
    userId: string,
    newName?: string,
    newEmail?: string,
    newDepartment?: string,
    newPosition?: string,
  ) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException("User not found");
    }

    if (newEmail !== user.email) {
      const existingUser = await this.prisma.user.findUnique({
        where: { email: newEmail },
      });

      if (existingUser) {
        throw new ConflictException("Email already in use");
      }
    }

    const isUnchanged =
      user.name === newName &&
      user.email === newEmail &&
      user.department === newDepartment &&
      user.position === newPosition;

    if (isUnchanged) {
      return {
        message: "No changes detected.",
      };
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: {
        name: newName,
        email: newEmail,
        department: newDepartment,
        position: newPosition,
      },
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
}
