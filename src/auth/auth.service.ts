import {
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { UsersService } from "../users/users.service";
import { JwtService } from "@nestjs/jwt";
import { AuthPayloadDto } from "./dto/auth.dto";
import { User } from "src/generated/prisma/client";
import * as bcrypt from "bcrypt";
import { ConfigService } from "@nestjs/config";

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {}

  async validateUser({ email, password }: AuthPayloadDto) {
    const user = await this.usersService.findOneByEmail(email);
    if (!user) throw new UnauthorizedException("Invalid credentials");

    const isMatch = await bcrypt.compare(password, user.password_hash);

    if (!isMatch) throw new UnauthorizedException("Invalid credentials");

    const { password_hash: _password_hash, ...result } = user;
    return result;
  }

  private async getTokens(user: Omit<User, "password_hash">) {
    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    const access_token = await this.jwtService.signAsync(payload, {
      secret: this.configService.get<string>("JWT_ACCESS_SECRET"),
      expiresIn: "15m",
    });

    const refresh_token = await this.jwtService.signAsync(payload, {
      secret: this.configService.get<string>("JWT_REFRESH_SECRET"),
      expiresIn: "1h",
    });

    console.log("ACCESS JWT:", access_token);
    console.log("REFRESH JWT:", refresh_token);

    return {
      access_token: access_token,
      refresh_token: refresh_token,
    };
  }

  private async updateRefreshToken(userId: string, refreshToken: string) {
    const hashedRefreshToken = await bcrypt.hash(refreshToken, 10);
    await this.usersService.update(userId, {
      refresh_token: hashedRefreshToken,
    });
  }

  async login(user: Omit<User, "password_hash">) {
    const tokens = await this.getTokens(user);
    await this.updateRefreshToken(user.id, tokens.refresh_token);
    return tokens;
  }

  async signup(name: string, email: string, password: string) {
    const newUser = await this.usersService.createUser(name, email, password);
    const { password_hash: _password_hash, ...userWithoutPassword } = newUser;
    return this.login(userWithoutPassword);
  }

  async refreshTokens(userId: string, refreshToken: string) {
    const user = await this.usersService.findOneById(userId);

    if (!user || !user.refresh_token)
      throw new ForbiddenException("Access Denied");

    const isMatch = await bcrypt.compare(refreshToken, user.refresh_token);
    if (!isMatch) throw new ForbiddenException("Access Denied");

    const { password_hash: _password_hash, ...userWithoutPassword } = user;
    const tokens = await this.getTokens(userWithoutPassword);
    await this.updateRefreshToken(userId, tokens.refresh_token);
    return tokens;
  }

  async logout(userId: string) {
    await this.usersService.update(userId, { refresh_token: null });
  }
}
