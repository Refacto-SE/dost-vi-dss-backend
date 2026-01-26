import { BadRequestException } from "@nestjs/common";
import { FileType } from "@/generated/prisma/enums";

export const detectFileType = (file: Express.Multer.File): FileType => {
  if (file.mimetype === "application/pdf") {
    return FileType.PDF;
  }

  if (
    file.mimetype ===
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    return FileType.DOCX;
  }

  throw new BadRequestException("Unsupported file type");
};
