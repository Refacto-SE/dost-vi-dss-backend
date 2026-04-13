import { Module, forwardRef } from "@nestjs/common";
import { AuthService } from "@/auth/auth.service";
import { AuthController } from "@/auth/auth.controller";
import { LocalStrategy } from "@/auth/strategies/local.strategy";
import { JwtStrategy } from "@/auth/strategies/jwt.strategy";
import { UsersModule } from "@/users/users.module";
import { PassportModule } from "@nestjs/passport";
import { JwtModule } from "@nestjs/jwt";
import { ConfigModule } from "@nestjs/config";
import { RefreshTokenStrategy } from "@/auth/strategies/refresh-token.strategy";
import { SystemConfigModule } from "@/system-config/system-config.module";
import { AuthTokenService } from "@/auth/services/auth-token.service";
import { AuthSessionService } from "@/auth/services/auth-session.service";
import { UserSessionRepository } from "@/auth/repositories/user-session.repository";

@Module({
  imports: [
    forwardRef(() => UsersModule),
    PassportModule,
    ConfigModule,
    JwtModule.register({}),
    SystemConfigModule,
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    AuthTokenService,
    AuthSessionService,
    UserSessionRepository,
    LocalStrategy,
    JwtStrategy,
    RefreshTokenStrategy,
  ],
  exports: [AuthService],
})
export class AuthModule {}
