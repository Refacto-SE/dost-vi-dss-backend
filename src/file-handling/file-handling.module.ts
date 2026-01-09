import { Module } from "@nestjs/common";
import { FileHandlingService } from "./file-handling.service";
import { FileHandlingController } from "./file-handling.controller";
import { PrismaModule } from "../prisma/prisma.module";

// Import repositories
import { FileRepository } from "./repositories";

// Import validators
import { FileValidator } from "./validators";

// Import services
import {
  FileStorageService,
  FileUploadService,
  FileRetrievalService,
  FileDeletionService,
} from "./services";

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
