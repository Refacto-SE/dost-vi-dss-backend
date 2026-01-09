import { Module } from "@nestjs/common";
import { FileHandlingService } from "./file-handling.service";
import { FileHandlingController } from "./file-handling.controller";
import { PrismaModule } from "../prisma/prisma.module";

@Module({
  imports: [PrismaModule],
  controllers: [FileHandlingController],
  providers: [FileHandlingService],
  exports: [FileHandlingService],
})
export class FileHandlingModule {}
