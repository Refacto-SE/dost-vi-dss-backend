import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { DEFAULT_SESSION_TIMEOUT_MINUTES } from "./constants/session-timeout.constants";

@Injectable()
export class SystemConfigService {
  constructor(private readonly prisma: PrismaService) {}

  async getSystemConfig() {
    let config = await this.prisma.systemConfig.findFirst();
    if (!config) {
      config = await this.prisma.systemConfig.create({
        data: {
          id: 1,
          sessionTimeoutMinutes: DEFAULT_SESSION_TIMEOUT_MINUTES,
        },
      });
    }
    return config;
  }

  async updateSessionTimeout(sessionTimeoutMinutes: number) {
    const config = await this.getSystemConfig();
    return this.prisma.systemConfig.update({
      where: { id: config.id },
      data: { sessionTimeoutMinutes },
    });
  }
}
