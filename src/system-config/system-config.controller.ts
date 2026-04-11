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
import { IsIn, IsNumber } from "class-validator";
import { ALLOWED_SESSION_TIMEOUT_MINUTES } from "./constants/session-timeout.constants";
import { ResponseMessage } from "@/common/decorators/response-message.decorator";

export class UpdateSystemConfigDto {
  @ApiProperty({
    enum: ALLOWED_SESSION_TIMEOUT_MINUTES,
    example: 30,
    description:
      "Allowed values are 30/60/120/240 minutes (plus 1 minute for testing).",
  })
  @IsNumber()
  @IsIn(ALLOWED_SESSION_TIMEOUT_MINUTES)
  sessionTimeoutMinutes!: number;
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
    return this.systemConfigService.updateSessionTimeout(
      updateDto.sessionTimeoutMinutes,
    );
  }
}
