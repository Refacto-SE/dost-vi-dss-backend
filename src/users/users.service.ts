import { ConflictException, Injectable } from "@nestjs/common";
import * as bcrypt from "bcrypt";
import { Role, UserStatus } from "../generated/prisma/enums";
import { PrismaService } from "../prisma/prisma.service";
import { NotFoundException } from "@nestjs/common";

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async createUser(name: string, email: string, password: string) {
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
        role: Role.EVALUATOR, //placeholder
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
}
