import { Module } from "@nestjs/common";
import { AppController } from "./app.controller";
import { AppService } from "./app.service";
import { AuthModule } from "./auth/auth.module";
<<<<<<< HEAD
import { UsersModule } from "./users/users.module";

@Module({
  imports: [AuthModule, UsersModule],
=======

@Module({
  imports: [AuthModule],
>>>>>>> dda4eb9 (feat: add initial NestJS JWT authentication)
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
