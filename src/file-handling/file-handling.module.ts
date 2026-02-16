import { Module } from "@nestjs/common";
import { FileHandlingService } from "@/file-handling/file-handling.service";
import { FileHandlingController } from "@/file-handling/file-handling.controller";
import { PrismaModule } from "@/prisma/prisma.module";

// Import validators
import { FileValidator } from "@/file-handling/validators";

// Import services
import {
  FileStorageService,
  FileUploadService,
  FileRetrievalService,
  FileDeletionService,
  FileCleanupService,
} from "@/file-handling/services";

@Module({
  imports: [PrismaModule],
  controllers: [FileHandlingController],
  providers: [
    // Validator
    FileValidator,

    // Services
    FileStorageService,
    FileUploadService,
    FileRetrievalService,
    FileDeletionService,
    FileCleanupService,

    // Main service
    FileHandlingService,
  ],
  exports: [FileHandlingService],
})
export class FileHandlingModule {}
