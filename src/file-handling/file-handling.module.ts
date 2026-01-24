import { Module } from "@nestjs/common";
import { FileHandlingService } from "@/file-handling/file-handling.service";
import { FileHandlingController } from "@/file-handling/file-handling.controller";
import { PrismaModule } from "@/prisma/prisma.module";

// Import repositories
import { FileRepository } from "@/file-handling/repositories";

// Import validators
import { FileValidator } from "@/file-handling/validators";

// Import services
import {
  FileStorageService,
  FileUploadService,
  FileRetrievalService,
  FileDeletionService,
} from "@/file-handling/services";

@Module({
  imports: [PrismaModule],
  controllers: [FileHandlingController],
  providers: [
    // Repository
    FileRepository,

    // Validator
    FileValidator,

    // Services
    FileStorageService,
    FileUploadService,
    FileRetrievalService,
    FileDeletionService,

    // Main service
    FileHandlingService,
  ],
  exports: [FileHandlingService],
})
export class FileHandlingModule {}
