import { IsUUID, IsNotEmpty } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class UploadFileDto {
  @ApiProperty({
    description: "UUID of the project this file belongs to",
    example: "550e8400-e29b-41d4-a716-446655440000",
    format: "uuid",
  })
  @IsUUID()
  @IsNotEmpty()
  project_id!: string;

  @ApiProperty({
    description: "UUID of the user uploading this file",
    example: "660e8400-e29b-41d4-a716-446655440001",
    format: "uuid",
  })
  @IsUUID()
  @IsNotEmpty()
  uploaded_by_id!: string;
}
