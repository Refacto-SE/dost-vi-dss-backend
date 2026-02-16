import { Injectable } from "@nestjs/common";
import { PrismaService } from "@/prisma/prisma.service";

/**
 * Repository for Project_Section entity.
 * Used for querying project sections with evaluation data.
 */
@Injectable()
export class ProjectSectionRepository {
  constructor(private prisma: PrismaService) {}

  async findByProjectId(projectId: string) {
    return this.prisma.project_Section.findMany({
      where: { project_id: projectId },
      include: {
        section: {
          select: {
            id: true,
            name: true,
          },
        },
        evaluations: {
          include: {
            explanation: true,
            recommendations: {
              include: {
                action_items: {
                  orderBy: { display_order: "asc" },
                },
              },
            },
            model_version: true,
            evaluator: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
          orderBy: { evaluated_at: "desc" },
        },
      },
    });
  }
}
