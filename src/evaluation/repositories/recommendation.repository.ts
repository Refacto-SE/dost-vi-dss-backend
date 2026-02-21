import { Injectable } from "@nestjs/common";
import { PrismaService } from "@/prisma/prisma.service";
import { Recommendation } from "@/generated/prisma/client";
import { UpdateRecommendationDto } from "@/evaluation/dto/update-recommendation.dto";

@Injectable()
export class RecommendationRepository {
  constructor(private prisma: PrismaService) {}

  async findById(id: string): Promise<Recommendation | null> {
    return this.prisma.recommendation.findUnique({
      where: { id },
    });
  }

  async update(
    id: string,
    data: UpdateRecommendationDto,
  ): Promise<Recommendation> {
    return this.prisma.recommendation.update({
      where: { id },
      data,
    });
  }
}
