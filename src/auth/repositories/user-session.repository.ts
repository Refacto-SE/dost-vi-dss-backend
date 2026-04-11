import { Injectable } from "@nestjs/common";
import { PrismaService } from "@/prisma/prisma.service";

@Injectable()
export class UserSessionRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(input: {
    id: string;
    userId: string;
    refreshTokenHash: string;
    expiresAt: Date;
  }) {
    return this.prisma.userSession.create({
      data: {
        id: input.id,
        user_id: input.userId,
        refresh_token_hash: input.refreshTokenHash,
        expires_at: input.expiresAt,
      },
    });
  }

  findBySessionAndUser(sessionId: string, userId: string) {
    return this.prisma.userSession.findFirst({
      where: {
        id: sessionId,
        user_id: userId,
      },
    });
  }

  updateRotation(sessionId: string, refreshTokenHash: string, expiresAt: Date) {
    return this.prisma.userSession.update({
      where: { id: sessionId },
      data: {
        refresh_token_hash: refreshTokenHash,
        last_activity_at: new Date(),
        expires_at: expiresAt,
      },
    });
  }

  revokeOne(sessionId: string) {
    return this.prisma.userSession.updateMany({
      where: {
        id: sessionId,
        revoked_at: null,
      },
      data: {
        revoked_at: new Date(),
      },
    });
  }

  revokeAllByUser(userId: string) {
    return this.prisma.userSession.updateMany({
      where: {
        user_id: userId,
        revoked_at: null,
      },
      data: {
        revoked_at: new Date(),
      },
    });
  }

  findActive(sessionId: string, userId: string) {
    return this.prisma.userSession.findFirst({
      where: {
        id: sessionId,
        user_id: userId,
        revoked_at: null,
        expires_at: {
          gt: new Date(),
        },
      },
    });
  }
}
