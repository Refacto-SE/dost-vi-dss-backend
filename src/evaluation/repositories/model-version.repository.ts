import { Injectable } from "@nestjs/common";
import { PrismaService } from "@/prisma/prisma.service";
import { Model_Version, Prisma } from "@/generated/prisma/client";

/**
 * Thin Prisma wrapper for Model_Version entity.
 */
@Injectable()
export class ModelVersionRepository {
  constructor(private prisma: PrismaService) {}

  async findActiveBySection(sectionId: string): Promise<Model_Version | null> {
    return this.prisma.model_Version.findFirst({
      where: {
        section_id: sectionId,
        is_active: true,
      },
    });
  }

  async findActiveBySections(
    sectionIds: string[],
  ): Promise<Map<string, Model_Version>> {
    const versions = await this.prisma.model_Version.findMany({
      where: {
        section_id: { in: sectionIds },
        is_active: true,
      },
    });

    const versionMap = new Map<string, Model_Version>();
    versions.forEach((v) => versionMap.set(v.section_id, v));
    return versionMap;
  }

  async findByNameAndVersion(
    sectionId: string,
    modelName: string,
    versionTag: string,
    tx?: Prisma.TransactionClient,
  ): Promise<Model_Version | null> {
    const client = tx || this.prisma;
    return client.model_Version.findFirst({
      where: {
        section_id: sectionId,
        model_name: modelName,
        version_tag: versionTag,
      },
    });
  }

  async create(
    data: {
      section_id: string;
      model_name: string;
      version_tag: string;
      storage_path: string;
      is_active: boolean;
    },
    tx?: Prisma.TransactionClient,
  ): Promise<Model_Version> {
    const client = tx || this.prisma;
    return client.model_Version.create({ data });
  }
}
