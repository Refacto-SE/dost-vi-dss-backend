import { ALLOWED_SESSION_TIMEOUT_MINUTES } from "@/system-config/constants/session-timeout.constants";
import { ApiProperty } from "@nestjs/swagger";

export class AuthResponseDto {
  @ApiProperty({
    description:
      "JWT access token for authenticating API requests (expires in 15 minutes). In normal login flows, the refresh token is set as an HttpOnly cookie; temp-password flows may omit it.",
    example:
      "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI2NjBlODQwMC1lMjliLTQxZDQtYTcxNi00NDY2NTU0NDAwMDEiLCJlbWFpbCI6InRlc3QuYWRtaW5AbWFpbC5jb20iLCJpYXQiOjE3MDYwMDAwMDAsImV4cCI6MTcwNjAwMDkwMH0.abcdef123456",
  })
  access_token!: string;

  @ApiProperty({
    description:
      "Indicates whether the authenticated user must change password before accessing other protected endpoints.",
    example: true,
  })
  password_change_required!: boolean;
}

export class UserProfileDto {
  @ApiProperty({
    description: "User's unique identifier",
    example: "660e8400-e29b-41d4-a716-446655440001",
  })
  id!: string;

  @ApiProperty({
    description: "User's full name",
    example: "Dr. Maria Santos",
  })
  name!: string;

  @ApiProperty({
    description: "User's email address",
    example: "maria.santos@dost.gov.ph",
  })
  email!: string;

  @ApiProperty({
    description: "User's role in the system",
    enum: ["ADMIN", "EVALUATOR"],
    example: "EVALUATOR",
  })
  role!: string;

  @ApiProperty({
    description: "Current account status",
    enum: ["ACTIVE", "DEACTIVATED", "PENDING", "EXPIRED"],
    example: "ACTIVE",
  })
  status!: string;

  @ApiProperty({
    description:
      "Indicates whether this is the user's first login and the app tour should be shown",
    example: true,
  })
  is_first_login!: boolean;

  @ApiProperty({
    description:
      "Configured inactivity timeout in minutes used by frontend idle timer",
    enum: ALLOWED_SESSION_TIMEOUT_MINUTES,
    example: 30,
  })
  sessionTimeoutMinutes!: number;
}
