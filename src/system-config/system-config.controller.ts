import { Controller, Get, Patch, Body, UseGuards } from "@nestjs/common";
import { SystemConfigService } from "./system-config.service";
import { JwtAuthGuard } from "@/auth/guards/jwt.guard";
import { RolesGuard } from "@/auth/guards/roles.guard";
import { Roles } from "@/auth/decorator/roles.decorator";
import { Role } from "@/generated/prisma/enums";
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiProperty,
} from "@nestjs/swagger";
import {
  IsIn,
  IsNumber,
  IsOptional,
  Max,
  Min,
  ValidateNested,
} from "class-validator";
import { ALLOWED_SESSION_TIMEOUT_MINUTES } from "./constants/session-timeout.constants";
import { ResponseMessage } from "@/common/decorators/response-message.decorator";
import {
  DEFAULT_THRESHOLD_SETTINGS,
  THRESHOLD_BOUNDS,
} from "./constants/threshold.constants";
import { Type } from "class-transformer";

class ThresholdSettingsDto {
  @ApiProperty({
    example: DEFAULT_THRESHOLD_SETTINGS.likelySuccessfulMin,
    description: "Minimum success rate for 'Likely Successful' label.",
    minimum: THRESHOLD_BOUNDS.min,
    maximum: THRESHOLD_BOUNDS.max,
  })
  @IsNumber()
  @Min(THRESHOLD_BOUNDS.min)
  @Max(THRESHOLD_BOUNDS.max)
  likelySuccessfulMin!: number;

  @ApiProperty({
    example: DEFAULT_THRESHOLD_SETTINGS.moderateRiskMin,
    description: "Minimum success rate for 'Moderate Risk' label.",
    minimum: THRESHOLD_BOUNDS.min,
    maximum: THRESHOLD_BOUNDS.max,
  })
  @IsNumber()
  @Min(THRESHOLD_BOUNDS.min)
  @Max(THRESHOLD_BOUNDS.max)
  moderateRiskMin!: number;

  @ApiProperty({
    example: DEFAULT_THRESHOLD_SETTINGS.atRiskMin,
    description: "Minimum success rate for 'At Risk' label.",
    minimum: THRESHOLD_BOUNDS.min,
    maximum: THRESHOLD_BOUNDS.max,
  })
  @IsNumber()
  @Min(THRESHOLD_BOUNDS.min)
  @Max(THRESHOLD_BOUNDS.max)
  atRiskMin!: number;
}

export class UpdateSystemConfigDto {
  @ApiProperty({
    enum: ALLOWED_SESSION_TIMEOUT_MINUTES,
    example: 30,
    description:
      "Allowed values are 30/60/120/240 minutes (plus 1 minute for testing).",
  })
  @IsOptional()
  @IsNumber()
  @IsIn(ALLOWED_SESSION_TIMEOUT_MINUTES)
  sessionTimeoutMinutes!: number;

  @ApiProperty({
    type: ThresholdSettingsDto,
    required: false,
    description: "Threshold settings for status classification.",
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => ThresholdSettingsDto)
  thresholdSettings?: ThresholdSettingsDto;
}

@ApiTags("System Config")
@Controller({ path: "system-config", version: "1" })
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class SystemConfigController {
  constructor(private readonly systemConfigService: SystemConfigService) {}

  @Get()
  @ApiOperation({ summary: "Get system configuration" })
  @Roles(Role.ADMIN)
  @ResponseMessage("Session settings retrieved successfully")
  async getConfig() {
    return this.systemConfigService.getSystemConfig();
  }

  @Patch()
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: "Update system configuration (Admin only)" })
  @ResponseMessage("Session timeout updated successfully.")
  async updateConfig(@Body() updateDto: UpdateSystemConfigDto) {
    const updates: Array<Promise<unknown>> = [];

    if (typeof updateDto.sessionTimeoutMinutes === "number") {
      updates.push(
        this.systemConfigService.updateSessionTimeout(
          updateDto.sessionTimeoutMinutes,
        ),
      );
    }

    if (updateDto.thresholdSettings) {
      updates.push(
        this.systemConfigService.updateThresholdSettings(
          updateDto.thresholdSettings,
        ),
      );
    }

    if (updates.length > 0) {
      await Promise.all(updates);
    }

    return this.systemConfigService.getSystemConfig();
  }
}
