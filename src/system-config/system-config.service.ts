import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { DEFAULT_SESSION_TIMEOUT_MINUTES } from "./constants/session-timeout.constants";

@Injectable()
export class SystemConfigService {
  constructor(private readonly prisma: PrismaService) {}

  async getSystemConfig() {
    return this.prisma.systemConfig.upsert({
      where: { id: 1 },
      update: {},
      create: {
        id: 1,
        sessionTimeoutMinutes: DEFAULT_SESSION_TIMEOUT_MINUTES,
      },
    });
  }

  async updateSessionTimeout(sessionTimeoutMinutes: number) {
    const config = await this.getSystemConfig();
    return this.prisma.systemConfig.update({
      where: { id: config.id },
      data: { sessionTimeoutMinutes },
    });
  }
}
