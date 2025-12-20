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
    const user = this.usersService.findOneByEmail(email);
    if (!user) throw new UnauthorizedException("Invalid credentials");

    const isMatch = await bcrypt.compare(password, user.password_hash);

    if (!isMatch) throw new UnauthorizedException("Invalid credentials");

    const { password_hash: _password_hash, ...result } = user;
    return result;
  }

  login(user: Omit<User, "password_hash">) {
    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    return {
      access_token: this.jwtService.sign(payload),
    };
  }

  async signup(name: string, email: string, password: string) {
    const newUser = await this.usersService.createUser(name, email, password);
    const { password_hash: _password_hash, ...userWithoutPassword } = newUser;
    return this.login(userWithoutPassword);
  }
}
