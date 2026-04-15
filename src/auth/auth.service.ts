import { Injectable, UnauthorizedException } from "@nestjs/common";
import { UsersService } from "@/users/users.service";
import { AuthPayloadDto } from "@/auth/dto/auth.dto";
import { User } from "@/generated/prisma/client";
import { Role, UserStatus } from "@/generated/prisma/enums";
import * as bcrypt from "bcrypt";
import { randomUUID } from "crypto";
import { ConfigService } from "@nestjs/config";
import { Response } from "express";
import {
  AUTH_CONSTANTS,
  getCookieOptions,
} from "@/auth/constants/auth.constants";
import { SystemConfigService } from "@/system-config/system-config.service";
import { AuthTokenService } from "@/auth/services/auth-token.service";
import { AuthSessionService } from "@/auth/services/auth-session.service";

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly configService: ConfigService,
    private readonly systemConfigService: SystemConfigService,
    private readonly authTokenService: AuthTokenService,
    private readonly authSessionService: AuthSessionService,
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
      password_change_deadline_at: _password_change_deadline_at,
      temporary_password_issued_at: _temporary_password_issued_at,
      ...result
    } = user;
    return result;
  }

  async getSessionTimeoutConfig() {
    return this.systemConfigService.getSystemConfig();
  }

  async login(user: Omit<User, "password_hash">) {
    const includeRefreshToken = !user.password_must_change;
    const sessionId = includeRefreshToken ? randomUUID() : undefined;
    const tokens = await this.authTokenService.issueTokens(user, {
      includeRefreshToken,
      sessionId,
    });

    if (tokens.refresh_token && sessionId) {
      await this.authSessionService.createSession(
        user.id,
        sessionId,
        tokens.refresh_token,
      );
    } else {
      await this.logout(user.id);
    }

    return tokens;
  }

  async issueAccessTokenOnly(user: Omit<User, "password_hash">) {
    const tokens = await this.authTokenService.issueTokens(user, {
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

  async refreshTokens(
    userId: string,
    refreshToken: string,
    sessionId?: string,
  ) {
    const user = await this.usersService.findOneById(userId);

    if (!user || !sessionId || !refreshToken) {
      throw new UnauthorizedException("Access Denied");
    }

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

    await this.authSessionService.validateRefreshSession(
      userId,
      sessionId,
      refreshToken,
    );

    const { password_hash: _password_hash, ...userWithoutPassword } = user;
    const tokens = await this.authTokenService.issueTokens(
      userWithoutPassword,
      {
        includeRefreshToken: !user.password_must_change,
        sessionId,
      },
    );

    if (tokens.refresh_token) {
      await this.authSessionService.rotateSession(
        sessionId,
        tokens.refresh_token,
      );
    } else {
      await this.authSessionService.revokeSession(sessionId);
      await this.logout(userId);
    }

    return tokens;
  }

  async logout(userId: string, sessionId?: string) {
    if (sessionId) {
      await this.authSessionService.revokeSession(sessionId);
    } else {
      await this.authSessionService.revokeAllUserSessions(userId);
    }
  }

  private getRefreshCookieOptions() {
    const env = this.configService.get<string>("NODE_ENV") || "development";
    const apiUrl = this.configService.get<string>("API_URL");
    const secureOverride = this.configService.get<string>("AUTH_COOKIE_SECURE");

    return getCookieOptions({ env, apiUrl, secureOverride });
  }

  /**
   * Set refresh token as HttpOnly cookie
   * @param res - Express response object
   * @param refreshToken - JWT refresh token
   */
  setRefreshTokenCookie(res: Response, refreshToken: string): void {
    const cookieOptions = this.getRefreshCookieOptions();

    res.cookie(AUTH_CONSTANTS.COOKIE_NAME, refreshToken, cookieOptions);
  }

  /**
   * Clear refresh token cookie on logout
   * @param res - Express response object
   */
  clearRefreshTokenCookie(res: Response): void {
    const cookieOptions = this.getRefreshCookieOptions();

    // Clear cookie with same options (required for proper deletion)
    res.clearCookie(AUTH_CONSTANTS.COOKIE_NAME, {
      httpOnly: cookieOptions.httpOnly,
      secure: cookieOptions.secure,
      sameSite: cookieOptions.sameSite,
      path: cookieOptions.path,
    });
  }
}
