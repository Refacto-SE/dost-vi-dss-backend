import { Module, forwardRef } from "@nestjs/common";
import { UsersService } from "@/users/users.service";
import { PrismaService } from "@/prisma/prisma.service";
import { UsersController } from "@/users/users.controller";
import { MailService } from "./mail/mail.service";
import { AuthModule } from "@/auth/auth.module";

@Module({
  imports: [forwardRef(() => AuthModule)],
  providers: [UsersService, PrismaService, MailService],
  exports: [UsersService],
  controllers: [UsersController],
})
export class UsersModule {}
