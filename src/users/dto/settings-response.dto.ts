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
    description: "Message after successfully updating profile information",
    example: "Password updated successfully",
  })
  message!: string;
}
