// import { ConflictException, Injectable } from "@nestjs/common";
// import * as bcrypt from "bcrypt";
// import { randomUUID } from "crypto";
// import { Role } from "./enums/role.enum";
// import { Status } from "./enums/status.enum";
// import { User } from "./types/user.type";
// import { PrismaService } from "../prisma/prisma.service";

// @Injectable()
// export class UsersService {
//   constructor(private readonly prisma: PrismaService) {}
//   async createUser(data: {
//     name: string;
//     email: string;
//     password_hash: string;
//     role?: Role;
//   }) {
//     return this.prisma.user.create({
//       data: {
//         name: data.name,
//         email: data.email,
//         password_hash: data.password_hash,
//         role: data.role ?? Role.Evaluator,
//         status: Status.Active,
//       },
//     });
//   // private readonly users: User[] = [
//   //   {
//   //     id: "dscdsc-1234-5678-abcdef",
//   //     name: "John Doe",
//   //     email: "ded@gmail.com",
//   //     password_hash:
//   //       "$2b$10$JKm/1q36wsmMpNbZpd3/fuPw9DsWqJLNkFfccZIRsr8GCMONBz50a", // pre-hashed for "password"
//   //     role: Role.Admin,
//   //     status: Status.Active,
//   //     refresh_token: null,
//   //     created_at: new Date(),
//   //   },
//   //   {
//   //     id: "asdasd-9876-5432-fedcba",
//   //     name: "Jane Smith",
//   //     email: "hdhdhjdjd@gmail.com",
//   //     password_hash:
//   //       "$2b$10$SYCbFGr4Sae5b3Rd2FS1e.AMnp6KysZel8KAkLNAwRtcdpBMxd9vK", // pre-hashed for "mypassword"
//   //     role: Role.Evaluator,
//   //     status: Status.Active,
//   //     refresh_token: null,
//   //     created_at: new Date(),
//   //   },
//   // ];

//   findOneByEmail(email: string) {
//     return this.users.find((user) => user.email === email);
//   }

//   findOneById(id: string) {
//     return this.users.find((user) => user.id === id);
//   }

//   update(id: string, data: Partial<User>): User | null {
//     const user = this.findOneById(id);
//     if (!user) return null;
//     Object.assign(user, data);
//     return user;
//   }

//   async createUser(name: string, email: string, password: string) {
//     if (this.findOneByEmail(email)) {
//       throw new ConflictException("Email already in use");
//     }

//     const hashedPassword = await bcrypt.hash(password, 10);

//     const newUser = {
//       id: randomUUID(),
//       name,
//       email,
//       password_hash: hashedPassword,
//       role: Role.Evaluator,
//       status: Status.Active,
//       created_at: new Date(),
//       refresh_token: null,
//     };
//     this.users.push(newUser);

//     return newUser;
//   }
// }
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
