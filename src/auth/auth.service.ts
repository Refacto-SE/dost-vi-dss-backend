import { Injectable, UnauthorizedException } from "@nestjs/common";
import { UsersService } from "../users/users.service";
import { JwtService } from "@nestjs/jwt";
import { AuthPayloadDto } from "./dto/auth.dto";
import { User } from "../users/types/user.type";
import * as bcrypt from "bcrypt";

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
  ) {}

  async validateUser({ email, password }: AuthPayloadDto) {
    console.log("EMAIL:", email);
    console.log("PASSWORD:", password);

    const user = this.usersService.findOneByEmail(email);
    if (!user) throw new UnauthorizedException("Invalid email");

    console.log("USER FOUND:", user);

    const isMatch = await bcrypt.compare(password, user.password_hash);

    console.log("PASSWORD MATCH:", isMatch);
    if (!isMatch) throw new UnauthorizedException("Invalid password");

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password_hash, ...result } = user;
    return result;
  }

  login(user: Omit<User, "password_hash">) {
    const payload = {
      sub: user.id,
      email: user.email,
    };

    return {
      access_token: this.jwtService.sign(payload),
    };
  }

  signup(name: string, email: string, password: string) {
    const newUser = this.usersService.createUser(name, email, password);
    return this.login(newUser);
  }
}
