import { ApiProperty } from "@nestjs/swagger";

export class ChangeProfileInfoResponseDto {
  @ApiProperty({
    description: "Message after successfully updating profile information",
    example: "Profile updated successfully",
  })
  message!: string;
}

export class ChangePasswordResponseDto {
  @ApiProperty({
    description: "Message after successfully updating password",
    example: "Password updated successfully",
  })
  message!: string;
}

export class CompleteTourResponseDto {
  @ApiProperty({
    description: "Message after successfully completing the onboarding tour",
    example: "Tour completed successfully",
  })
  message!: string;
}
