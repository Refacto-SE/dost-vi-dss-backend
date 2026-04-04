import { Module } from "@nestjs/common";
import { UsersService } from "@/users/users.service";
import { UserPasswordService } from "@/users/user-password.service";
import { PrismaService } from "@/prisma/prisma.service";
import { UsersController } from "@/users/users.controller";
import { MailService } from "./mail/mail.service";

@Module({
  providers: [UsersService, UserPasswordService, PrismaService, MailService],
  exports: [UsersService, UserPasswordService],
  controllers: [UsersController],
})
export class UsersModule {}
