// import { Injectable } from "@nestjs/common";
// import { AuthPayloadDto } from "./dto/auth.dto";
// import { JwtService } from "@nestjs/jwt";

// const fakeUsers = [
//   { id: 1, username: "user1", password: "pass1" },
//   { id: 2, username: "user2", password: "pass2" },
// ];
// @Injectable()
// export class AuthService {
//   constructor(private jwtService: JwtService) {}
//   validateUser({ username, password }: AuthPayloadDto) {
//     const findUser = fakeUsers.find((user) => user.username === username);
//     if (!findUser) return null;

//     if (password === findUser.password) {
//       // eslint-disable-next-line @typescript-eslint/no-unused-vars
//       const { password, ...user } = findUser;
//       return this.jwtService.sign(user);
//     }
//   }
// }

import { Injectable } from "@nestjs/common";
import { User, UsersService } from "../users/users.service";
import { JwtService } from "@nestjs/jwt";
import { AuthPayloadDto } from "./dto/auth.dto";

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
  ) {}

  validateUser({ username, password }: AuthPayloadDto) {
    const user = this.usersService.findOne(username);
    if (!user) return null;

    // later replace with bcrypt.compare
    if (user.password !== password) return null;

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password: _password, ...result } = user;
    return this.jwtService.sign(user);
    return result; // RETURN USER, NOT TOKEN
  }

  login(user: User) {
    const payload = {
      username: user.username,
      sub: user.userId, // or user.id
    };

    return {
      access_token: this.jwtService.sign(payload),
    };
  }
}
