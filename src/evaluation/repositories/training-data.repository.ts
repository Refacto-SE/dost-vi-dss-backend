import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { Training_Data } from "src/generated/prisma/client";

/**
 * Thin Prisma wrapper for Training_Data entity.
 */
@Injectable()
export class TrainingDataRepository {
  constructor(private prisma: PrismaService) {}

  async create(data: {
    project_section_id: string;
    processed_text: string;
    repayment_success: number;
  }): Promise<Training_Data> {
    return this.prisma.training_Data.create({ data });
  }

  async count(): Promise<number> {
    return this.prisma.training_Data.count();
  }

  async findByProjectSectionId(
    projectSectionId: string,
  ): Promise<Training_Data[]> {
    return this.prisma.training_Data.findMany({
      where: { project_section_id: projectSectionId },
    });
  }
}
