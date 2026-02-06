import { Module } from "@nestjs/common";
import { UsersService } from "@/users/users.service";
import { PrismaService } from "@/prisma/prisma.service";
import { UsersController } from "@/users/users.controller";
import { UsersManagementService } from "@/users/services";
import { UsersManagementRepository } from "@/users/repositories";

@Module({
  providers: [
    UsersService,
    PrismaService,
    UsersManagementRepository,
    UsersManagementService,
  ],
  exports: [UsersService],
  controllers: [UsersController],
})
export class UsersModule {}
