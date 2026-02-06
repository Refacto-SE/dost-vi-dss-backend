import { Module } from "@nestjs/common";
import { UsersService } from "@/users/users.service";
import { PrismaService } from "@/prisma/prisma.service";
import { UsersController } from "@/users/users.controller";
import { UsersRepository } from "./repositories/users.repositories";

@Module({
  providers: [UsersService, PrismaService, UsersRepository],
  exports: [UsersService],
  controllers: [UsersController],
})
export class UsersModule {}
