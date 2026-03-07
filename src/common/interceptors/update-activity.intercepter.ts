import { User } from "@/generated/prisma/client";
import { PrismaService } from "@/prisma/prisma.service";
import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from "@nestjs/common";
import { Request } from "express";

@Injectable()
export class UpdateActivityInterceptor implements NestInterceptor {
  constructor(private prisma: PrismaService) {}

  async intercept(context: ExecutionContext, next: CallHandler) {
    const request = context.switchToHttp().getRequest<Request>();
    const user = request.user as User;

    if (user?.id) {
      console.log("Updating last_active_at for:", user.id);

      await this.prisma.user.update({
        where: { id: user.id },
        data: { last_active_at: new Date() },
      });
    }

    return next.handle();
  }
}
