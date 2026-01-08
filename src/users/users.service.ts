import { ConflictException, Injectable } from "@nestjs/common";
import * as bcrypt from "bcrypt";
import { randomUUID } from "crypto";
import { Role } from "./enums/role.enum";
import { Status } from "./enums/status.enum";
import { User } from "./types/user.type";

@Injectable()
export class UsersService {
  private readonly users: User[] = [
    {
      id: "dscdsc-1234-5678-abcdef",
      name: "John Doe",
      email: "ded@gmail.com",
      password_hash:
        "$2b$10$JKm/1q36wsmMpNbZpd3/fuPw9DsWqJLNkFfccZIRsr8GCMONBz50a", // pre-hashed for "password"
      role: Role.Admin,
      status: Status.Active,
      refresh_token: null,
      created_at: new Date(),
    },
    {
      id: "asdasd-9876-5432-fedcba",
      name: "Jane Smith",
      email: "hdhdhjdjd@gmail.com",
      password_hash:
        "$2b$10$SYCbFGr4Sae5b3Rd2FS1e.AMnp6KysZel8KAkLNAwRtcdpBMxd9vK", // pre-hashed for "mypassword"
      role: Role.Evaluator,
      status: Status.Active,
      refresh_token: null,
      created_at: new Date(),
    },
  ];

  findOneByEmail(email: string) {
    return this.users.find((user) => user.email === email);
  }

  findOneById(id: string) {
    return this.users.find((user) => user.id === id);
  }

  update(id: string, data: Partial<User>): User | null {
    const user = this.findOneById(id);
    if (!user) return null;
    Object.assign(user, data);
    return user;
  }

  async createUser(name: string, email: string, password: string) {
    if (this.findOneByEmail(email)) {
      throw new ConflictException("Email already in use");
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = {
      id: randomUUID(),
      name,
      email,
      password_hash: hashedPassword,
      role: Role.Evaluator,
      status: Status.Active,
      created_at: new Date(),
      refresh_token: null,
    };
    this.users.push(newUser);

    return newUser;
  }
}
