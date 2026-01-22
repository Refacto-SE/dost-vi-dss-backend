import { ApiProperty } from "@nestjs/swagger";

export class AuthResponseDto {
  @ApiProperty({
    description:
      "JWT access token for authenticating API requests (expires in 15 minutes)",
    example:
      "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI2NjBlODQwMC1lMjliLTQxZDQtYTcxNi00NDY2NTU0NDAwMDEiLCJlbWFpbCI6InRlc3QuYWRtaW5AbWFpbC5jb20iLCJpYXQiOjE3MDYwMDAwMDAsImV4cCI6MTcwNjAwMDkwMH0.abcdef123456",
  })
  access_token!: string;

  @ApiProperty({
    description:
      "JWT refresh token for obtaining new access tokens (expires in 7 days)",
    example:
      "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI2NjBlODQwMC1lMjliLTQxZDQtYTcxNi00NDY2NTU0NDAwMDEiLCJpYXQiOjE3MDYwMDAwMDAsImV4cCI6MTcwNjYwNDgwMH0.xyz789",
  })
  refresh_token!: string;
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
    enum: ["ACTIVE", "INACTIVE", "SUSPENDED"],
    example: "ACTIVE",
  })
  status!: string;
}
