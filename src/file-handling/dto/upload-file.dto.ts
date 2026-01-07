import { IsUUID, IsEnum, IsNotEmpty } from "class-validator";
import { FileType } from "src/generated/prisma/enums";

export class UploadFileDto {
  @IsUUID()
  @IsNotEmpty()
  project_id!: string;

  @IsUUID()
  @IsNotEmpty()
  uploaded_by_id!: string;

  @IsEnum(FileType)
  @IsNotEmpty()
  file_type!: FileType;

  @IsEnum(["PROJECT_PROPOSAL", "TNA"])
  @IsNotEmpty()
  document_type!: "PROJECT_PROPOSAL" | "TNA";
}
