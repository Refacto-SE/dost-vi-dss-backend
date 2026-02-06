import { PrismaService } from "@/prisma/prisma.service";
import { Injectable } from "@nestjs/common";

@Injectable()
export class UsersRepository {
  constructor(private prisma: PrismaService) {}

  async getUsersSummary() {
    const [totalUsers, totalAdministrators, totalEvaluators, totalEvaluations] =
      await Promise.all([
        this.prisma.user.count(),
        this.prisma.user.count({
          where: { role: "ADMIN" },
        }),
        this.prisma.user.count({
          where: {
            role: "EVALUATOR",
          },
        }),
        this.prisma.evaluation.count(),
      ]);

    return {
      totalUsers,
      totalAdministrators,
      totalEvaluators,
      totalEvaluations,
    };
  }
}
