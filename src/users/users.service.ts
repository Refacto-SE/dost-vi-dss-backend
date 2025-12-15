import { ConflictException, Injectable } from "@nestjs/common";
import * as bcrypt from "bcrypt";
import { randomUUID } from "crypto";
@Injectable()
export class UsersService {
  private readonly users = [
    {
      id: "dscdsc-1234-5678-abcdef",
      name: "John Doe",
      email: "ded@gmal.com",
      // password_hash: bcrypt.hashSync("password", 10), // hash generated at runtime
      password_hash:
        "$2b$10$JKm/1q36wsmMpNbZpd3/fuPw9DsWqJLNkFfccZIRsr8GCMONBz50a", // pre-hashed for "password"
      role: "admin",
      status: "active",
      created_at: new Date(),
    },
    {
      id: "asdasd-9876-5432-fedcba",
      name: "Jane Smith",
      email: "hdhdhjdjd@gmail.com",
      // password_hash: bcrypt.hashSync("mypassword", 10),
      password_hash:
        "$2b$10$SYCbFGr4Sae5b3Rd2FS1e.AMnp6KysZel8KAkLNAwRtcdpBMxd9vK", // pre-hashed for "mypassword"
      role: "user",
      status: "active",
      created_at: new Date(),
    },
  ];

  findOneByEmail(email: string) {
    return this.users.find((user) => user.email === email);
  }

  createUser(name: string, email: string, password: string) {
    if (this.findOneByEmail(email)) {
      throw new ConflictException("Email already in use");
    }

    const hashedPassword = bcrypt.hashSync(password, 10);

    const newUser = {
      id: randomUUID(),
      name: name,
      email: email,
      password_hash: hashedPassword,
      role: "user",
      status: "active",
      created_at: new Date(),
    };
    this.users.push(newUser);
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password_hash, ...userWithoutPassword } = newUser;
    return userWithoutPassword;
  }
}
