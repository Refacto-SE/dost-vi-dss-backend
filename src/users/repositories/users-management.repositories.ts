import { PrismaService } from "@/prisma/prisma.service";
import { Injectable } from "@nestjs/common";

@Injectable()
export class UsersManagementRepository {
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

  async getAllUsers() {
    const users = await this.prisma.user.findMany({
      where: {
        role: { in: ["ADMIN", "EVALUATOR"] },
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
      },
    });

    const evaluationCounts = await this.prisma.evaluation.groupBy({
      by: ["evaluator_id"],
      _count: {
        evaluator_id: true,
      },
    });

    const countMap = new Map(
      evaluationCounts.map((e) => [e.evaluator_id, e._count.evaluator_id]),
    );

    return users.map((user) => ({
      ...user,
      evaluatedProjectCount: countMap.get(user.id) ?? 0,
    }));
  }
}
