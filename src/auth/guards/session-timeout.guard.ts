// import { User } from "@/generated/prisma/client";
// import { PrismaService } from "@/prisma/prisma.service";
// import {
//   CallHandler,
//   CanActivate,
//   ExecutionContext,
//   Injectable,
//   NestInterceptor,
//   UnauthorizedException,
// } from "@nestjs/common";
// import { Request } from "express";
// import { IS_PUBLIC_KEY } from "@/auth/decorator/public.decorator";
// import { Reflector } from "@nestjs/core";
// @Injectable()
// export class SessionTimeoutGuard implements CanActivate {
//   constructor(
//     private prisma: PrismaService,
//     private reflector: Reflector,
//   ) {}

//   async canActivate(context: ExecutionContext) {
//     const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
//       context.getHandler(),
//       context.getClass(),
//     ]);
//     if (isPublic) {
//       return true;
//     }
//     const request = context.switchToHttp().getRequest<Request>();
//     const user = request.user as User;

//     if (!user) return true; // public route

//     // Fetch user from DB to get latest last_active_at
//     const dbUser = await this.prisma.user.findUnique({
//       where: { id: user.id },
//     });

//     const lastActive = dbUser?.last_active_at ?? dbUser?.created_at;
//     if (!lastActive) return true;

//     const setting = await this.prisma.systemSetting.findUnique({
//       where: { key: "session_timeout" },
//     });
//     const timeoutSeconds = parseInt(setting?.value ?? "10"); // 10 min default

//     const secondsInactive = (Date.now() - lastActive.getTime()) / 1000;
//     console.log("Seconds inactive:", secondsInactive);
//     if (secondsInactive > timeoutSeconds) {
//       // Invalidate refresh token
//       await this.prisma.user.update({
//         where: { id: user.id },
//         data: { refresh_token: null },
//       });

//       throw new UnauthorizedException("Session expired due to inactivity");
//     }

//     console.log("Updating last_active_at for:", user.id);

//     // Optionally update last_active_at for this request
//     if (user?.id) {
//       console.log("Updating last_active_at for:", user.id);

//       await this.prisma.user.update({
//         where: { id: user.id },
//         data: { last_active_at: new Date() },
//       });
//     }

//     return true;
//   }
// }
