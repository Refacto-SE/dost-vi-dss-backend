import { Injectable, UnauthorizedException } from "@nestjs/common";
import { UsersService } from "@/users/users.service";
import { JwtService } from "@nestjs/jwt";
import { AuthPayloadDto } from "@/auth/dto/auth.dto";
import { User } from "@/generated/prisma/client";
import { Role, UserStatus } from "@/generated/prisma/enums";
import * as bcrypt from "bcrypt";
import { ConfigService } from "@nestjs/config";
import { Response } from "express";
import {
  AUTH_CONSTANTS,
  getCookieOptions,
} from "@/auth/constants/auth.constants";

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {}

  async updateUserStatus(userId: string, status: UserStatus) {
    await this.usersService.updateUserStatus(userId, status);
  }

  async validateUser({ email, password }: AuthPayloadDto) {
    const user = await this.usersService.findOneByEmail(email);
    if (!user) throw new UnauthorizedException("Invalid credentials");

    const isMatch = await bcrypt.compare(password, user.password_hash);

    if (!isMatch) throw new UnauthorizedException("Invalid credentials");

    if (user.status === UserStatus.EXPIRED) {
      throw new UnauthorizedException(
        "Your temporary password has expired. Please contact your administrator to request a new temporary password.",
      );
    }

    if (
      user.password_must_change &&
      user.password_change_deadline_at &&
      user.password_change_deadline_at < new Date()
    ) {
      await this.updateUserStatus(user.id, UserStatus.EXPIRED);
      await this.logout(user.id);
      throw new UnauthorizedException(
        "Your temporary password has expired. Please contact your administrator to request a new temporary password.",
      );
    }

    const {
      password_hash: _password_hash,
      refresh_token: _refresh_token,
      password_change_deadline_at: _password_change_deadline_at,
      temporary_password_issued_at: _temporary_password_issued_at,
      ...result
    } = user;
    return result;
  }

  private async getTokens(
    user: Omit<User, "password_hash">,
    options?: { includeRefreshToken?: boolean },
  ) {
    const includeRefreshToken = options?.includeRefreshToken ?? true;
    const tokenScope = user.password_must_change
      ? "password_change_only"
      : "full_access";

    const payload = {
      [AUTH_CONSTANTS.JWT_SUBJECT_KEY]: user.id,
      [AUTH_CONSTANTS.JWT_EMAIL_KEY]: user.email,
      name: user.name,
      [AUTH_CONSTANTS.JWT_ROLE_KEY]: user.role,
      token_scope: tokenScope,
    };

    const access_token = await this.jwtService.signAsync(payload, {
      secret: this.configService.getOrThrow<string>("JWT_ACCESS_SECRET"),
      expiresIn: AUTH_CONSTANTS.ACCESS_TOKEN_EXPIRY,
    });

    const refresh_token = includeRefreshToken
      ? await this.jwtService.signAsync(payload, {
          secret: this.configService.getOrThrow<string>("JWT_REFRESH_SECRET"),
          expiresIn: AUTH_CONSTANTS.REFRESH_TOKEN_EXPIRY,
        })
      : undefined;

    return {
      access_token,
      refresh_token,
      password_change_required: user.password_must_change,
    };
  }

  private async updateRefreshToken(userId: string, refreshToken: string) {
    const hashedRefreshToken = await bcrypt.hash(refreshToken, 10);
    await this.usersService.update(userId, {
      refresh_token: hashedRefreshToken,
    });
  }

  async login(user: Omit<User, "password_hash">) {
    const tokens = await this.getTokens(user, {
      includeRefreshToken: !user.password_must_change,
    });

    if (tokens.refresh_token) {
      await this.updateRefreshToken(user.id, tokens.refresh_token);
    } else {
      await this.logout(user.id);
    }

    return tokens;
  }

  async issueAccessTokenOnly(user: Omit<User, "password_hash">) {
    const tokens = await this.getTokens(user, {
      includeRefreshToken: false,
    });

    return {
      access_token: tokens.access_token,
      password_change_required: tokens.password_change_required,
    };
  }

  async signup(
    name: string,
    email: string,
    password: string,
    role: Role,
    office: string,
    position: string,
  ) {
    const newUser = await this.usersService.createUser(
      name,
      email,
      password,
      role,
      office,
      position,
    );
    const { password_hash: _password_hash, ...userWithoutPassword } = newUser;
    return this.login(userWithoutPassword);
  }

  async refreshTokens(userId: string, refreshToken: string) {
    const user = await this.usersService.findOneById(userId);

    if (!user || !user.refresh_token)
      throw new UnauthorizedException("Access Denied");

    if (user.status === UserStatus.EXPIRED) {
      await this.logout(user.id);
      throw new UnauthorizedException(
        "Your temporary password has expired. Please contact your administrator to request a new temporary password.",
      );
    }

    if (
      user.password_must_change &&
      user.password_change_deadline_at &&
      user.password_change_deadline_at < new Date()
    ) {
      await this.updateUserStatus(user.id, UserStatus.EXPIRED);
      await this.logout(user.id);
      throw new UnauthorizedException(
        "Your temporary password has expired. Please contact your administrator to request a new temporary password.",
      );
    }

    if (user.status === UserStatus.DEACTIVATED) {
      throw new UnauthorizedException(
        "Your account has been deactivated. Please contact admin.",
      );
    }

    const isMatch = await bcrypt.compare(refreshToken, user.refresh_token);
    if (!isMatch) throw new UnauthorizedException("Access Denied");

    const { password_hash: _password_hash, ...userWithoutPassword } = user;
    const tokens = await this.getTokens(userWithoutPassword, {
      includeRefreshToken: !user.password_must_change,
    });

    if (tokens.refresh_token) {
      await this.updateRefreshToken(userId, tokens.refresh_token);
    } else {
      await this.logout(userId);
    }

    return tokens;
  }

  async logout(userId: string) {
    await this.usersService.update(userId, { refresh_token: null });
  }

  /**
   * Set refresh token as HttpOnly cookie
   * @param res - Express response object
   * @param refreshToken - JWT refresh token
   */
  setRefreshTokenCookie(res: Response, refreshToken: string): void {
    const env = this.configService.get<string>("NODE_ENV") || "development";
    const cookieOptions = getCookieOptions(env);

    res.cookie(AUTH_CONSTANTS.COOKIE_NAME, refreshToken, cookieOptions);
  }

  /**
   * Clear refresh token cookie on logout
   * @param res - Express response object
   */
  clearRefreshTokenCookie(res: Response): void {
    const env = this.configService.get<string>("NODE_ENV") || "development";
    const cookieOptions = getCookieOptions(env);

    // Clear cookie with same options (required for proper deletion)
    res.clearCookie(AUTH_CONSTANTS.COOKIE_NAME, {
      httpOnly: cookieOptions.httpOnly,
      secure: cookieOptions.secure,
      sameSite: cookieOptions.sameSite,
      path: cookieOptions.path,
    });
  }
}
