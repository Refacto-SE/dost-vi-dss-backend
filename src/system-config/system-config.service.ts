import { BadRequestException, Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { DEFAULT_SESSION_TIMEOUT_MINUTES } from "./constants/session-timeout.constants";
import { DEFAULT_THRESHOLD_SETTINGS } from "./constants/threshold.constants";

export interface ThresholdSettings {
  likelySuccessfulMin: number;
  moderateRiskMin: number;
  atRiskMin: number;
}

export interface SystemConfigWithThresholds {
  id: number;
  sessionTimeoutMinutes: number;
  likelySuccessfulMin: number;
  moderateRiskMin: number;
  atRiskMin: number;
  updated_at: Date;
}

@Injectable()
export class SystemConfigService {
  constructor(private readonly prisma: PrismaService) {}

  private validateThresholdSettings(
    thresholdSettings: ThresholdSettings,
  ): void {
    const { likelySuccessfulMin, moderateRiskMin, atRiskMin } =
      thresholdSettings;

    if (
      likelySuccessfulMin <= moderateRiskMin ||
      moderateRiskMin <= atRiskMin
    ) {
      throw new BadRequestException(
        "Invalid threshold order: likelySuccessfulMin must be greater than moderateRiskMin, and moderateRiskMin must be greater than atRiskMin.",
      );
    }
  }

  async getSystemConfig(): Promise<SystemConfigWithThresholds> {
    return this.prisma.systemConfig.upsert({
      where: { id: 1 },
      update: {},
      create: {
        id: 1,
        sessionTimeoutMinutes: DEFAULT_SESSION_TIMEOUT_MINUTES,
        likelySuccessfulMin: DEFAULT_THRESHOLD_SETTINGS.likelySuccessfulMin,
        moderateRiskMin: DEFAULT_THRESHOLD_SETTINGS.moderateRiskMin,
        atRiskMin: DEFAULT_THRESHOLD_SETTINGS.atRiskMin,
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

  async updateThresholdSettings(thresholdSettings: ThresholdSettings) {
    this.validateThresholdSettings(thresholdSettings);

    const config = await this.getSystemConfig();

    return this.prisma.systemConfig.update({
      where: { id: config.id },
      data: {
        likelySuccessfulMin: thresholdSettings.likelySuccessfulMin,
        moderateRiskMin: thresholdSettings.moderateRiskMin,
        atRiskMin: thresholdSettings.atRiskMin,
      },
    });
  }

  async getThresholdSettings(): Promise<ThresholdSettings> {
    const config = await this.getSystemConfig();

    return {
      likelySuccessfulMin: config.likelySuccessfulMin,
      moderateRiskMin: config.moderateRiskMin,
      atRiskMin: config.atRiskMin,
    };
  }
}
