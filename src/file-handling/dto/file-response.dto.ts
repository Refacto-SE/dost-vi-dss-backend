import { FileType } from "src/generated/prisma/enums";

export class FileResponseDto {
  id!: string;
  project_id!: string;
  uploaded_by_id!: string;
  file_type!: FileType;
  document_type!: "PROJECT_PROPOSAL" | "TNA";
  filename!: string;
  storage_path!: string;
  uploaded_at!: Date;

  // Optional: Include uploader info
  uploaded_by?: {
    id: string;
    name: string;
    email: string;
  };

  constructor(partial: Partial<FileResponseDto>) {
    Object.assign(this, partial);
  }
}
