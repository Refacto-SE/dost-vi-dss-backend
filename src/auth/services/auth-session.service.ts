import { Injectable, UnauthorizedException } from "@nestjs/common";
import * as bcrypt from "bcrypt";
import { AUTH_CONSTANTS } from "@/auth/constants/auth.constants";
import { UserSessionRepository } from "@/auth/repositories/user-session.repository";
import { SystemConfigService } from "@/system-config/system-config.service";

@Injectable()
export class AuthSessionService {
  constructor(
    private readonly userSessionRepository: UserSessionRepository,
    private readonly systemConfigService: SystemConfigService,
  ) {}

  async createSession(userId: string, sessionId: string, refreshToken: string) {
    const hashedRefreshToken = await bcrypt.hash(refreshToken, 10);
    const expiresAt = new Date(
      Date.now() + AUTH_CONSTANTS.REFRESH_TOKEN_EXPIRY_MS,
    );

    await this.userSessionRepository.create({
      id: sessionId,
      userId,
      refreshTokenHash: hashedRefreshToken,
      expiresAt,
    });
  }

  async rotateSession(sessionId: string, refreshToken: string) {
    const hashedRefreshToken = await bcrypt.hash(refreshToken, 10);
    const expiresAt = new Date(
      Date.now() + AUTH_CONSTANTS.REFRESH_TOKEN_EXPIRY_MS,
    );

    await this.userSessionRepository.updateRotation(
      sessionId,
      hashedRefreshToken,
      expiresAt,
    );
  }

  async revokeSession(sessionId: string) {
    await this.userSessionRepository.revokeOne(sessionId);
  }

  async revokeAllUserSessions(userId: string) {
    await this.userSessionRepository.revokeAllByUser(userId);
  }

  async validateRefreshSession(
    userId: string,
    sessionId: string,
    refreshToken: string,
  ) {
    const session = await this.userSessionRepository.findBySessionAndUser(
      sessionId,
      userId,
    );

    if (!session || session.revoked_at) {
      throw new UnauthorizedException("Access Denied");
    }

    if (session.expires_at < new Date()) {
      await this.revokeSession(sessionId);
      throw new UnauthorizedException("Access Denied");
    }

    const systemConfig = await this.systemConfigService.getSystemConfig();
    const inactivityWindowMs = systemConfig.sessionTimeoutMinutes * 60 * 1000;
    const idleTimeMs = Date.now() - session.last_activity_at.getTime();

    if (idleTimeMs > inactivityWindowMs) {
      await this.revokeSession(sessionId);
      throw new UnauthorizedException("Session expired due to inactivity");
    }

    const isMatch = await bcrypt.compare(
      refreshToken,
      session.refresh_token_hash,
    );
    if (!isMatch) {
      await this.revokeSession(sessionId);
      throw new UnauthorizedException("Access Denied");
    }
  }

  async findActiveSession(sessionId: string, userId: string) {
    return this.userSessionRepository.findActive(sessionId, userId);
  }
}
