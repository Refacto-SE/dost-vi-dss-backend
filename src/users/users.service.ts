import { ConflictException, Injectable } from "@nestjs/common";
import * as bcrypt from "bcrypt";
import { Role, UserStatus } from "../generated/prisma/enums";
import { PrismaService } from "../prisma/prisma.service";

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

  // FIND BY EMAIL
  findOneByEmail(email: string) {
    return this.prisma.user.findUnique({
      where: { email },
    });
  }

  // FIND BY ID
  findOneById(id: string) {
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
    const result = await this.prisma.user.updateMany({
      where: { id },
      data,
    });

    if (result.count === 0) {
      throw new Error(`User with id ${id} not found`);
    }
  }
}
