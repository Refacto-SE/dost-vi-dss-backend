import { Controller, Get } from "@nestjs/common";
import { AppService } from "./app.service";
import { PrismaService } from "./prisma/prisma.service";
import { Public } from "./auth/decorator/public.decorator";

@Controller({ path: "", version: "1" })
export class AppController {
  constructor(
    private readonly appService: AppService,
    private prisma: PrismaService,
  ) {}

  @Get()
  @Public()
  getHello(): string {
    return this.appService.getHello();
  }

  @Get("health")
  async healthCheck() {
    try {
      // Try to query the database - this will fail if connection is bad
      await this.prisma.$queryRaw`SELECT current_database()`;

      return {
        status: "ok",
        database: "connected",
        timestamp: new Date().toISOString(),
      };
    } catch (error: unknown) {
      return {
        status: "error",
        database: "disconnected",
        error: error instanceof Error ? error.message : String(error),
        timestamp: new Date().toISOString(),
      };
    }
  }

  @Get("debug-env")
  debugEnv() {
    return {
      databaseUrl: process.env.DATABASE_URL,
    };
  }
}
