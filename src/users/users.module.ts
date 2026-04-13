import { Module, forwardRef } from "@nestjs/common";
import { UsersService } from "@/users/users.service";
import { PrismaService } from "@/prisma/prisma.service";
import { UsersController } from "@/users/users.controller";
import { MailService } from "./mail/mail.service";
import { AuthModule } from "@/auth/auth.module";
import { UsersRepository } from "@/users/repositories";
import {
  InitialAdminBootstrapService,
  UserAdminAccountService,
  UserMaintenanceService,
  UserPasswordHelperService,
  UserProfileService,
  UserReadService,
  UserWriteService,
} from "@/users/services";

@Module({
  imports: [forwardRef(() => AuthModule)],
  providers: [
    UsersService,
    PrismaService,
    MailService,
    UsersRepository,
    UserPasswordHelperService,
    UserReadService,
    UserWriteService,
    UserProfileService,
    UserAdminAccountService,
    UserMaintenanceService,
    InitialAdminBootstrapService,
  ],
  exports: [UsersService],
  controllers: [UsersController],
})
export class UsersModule {}
