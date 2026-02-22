import { BadRequestException } from "@nestjs/common";
import { Test, TestingModule } from "@nestjs/testing";
import { PrismaService } from "@/prisma/prisma.service";
import { ProjectRepository } from "@/project-proposal/repositories/project.repository";

describe("ProjectRepository", () => {
  let repository: ProjectRepository;
  const prismaMock = {
    project: {
      findMany: jest.fn(),
      update: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProjectRepository,
        {
          provide: PrismaService,
          useValue: prismaMock,
        },
      ],
    }).compile();

    repository = module.get<ProjectRepository>(ProjectRepository);
    jest.clearAllMocks();
  });

  describe("updateSummary", () => {
    it("should throw BadRequestException when payload is empty", async () => {
      await expect(repository.updateSummary("project-1", {})).rejects.toThrow(
        new BadRequestException(
          "At least one field must be provided for update",
        ),
      );
      expect(prismaMock.project.update).not.toHaveBeenCalled();
    });

    it("should update proponent name and map response fields", async () => {
      prismaMock.project.update.mockResolvedValue({
        id: "project-1",
        project_title: "Updated title",
        budget: "800000",
        sector: "Agriculture",
        proponent: { name: "Updated Proponent" },
        meta_evaluation: { evaluated_at: new Date("2026-02-20T00:00:00.000Z") },
      });

      const result = await repository.updateSummary("project-1", {
        proponent_name: "Updated Proponent",
      });

      expect(prismaMock.project.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: "project-1" },
          data: expect.objectContaining({
            proponent: {
              update: {
                name: "Updated Proponent",
              },
            },
          }),
        }),
      );
      expect(result).toEqual({
        id: "project-1",
        project_title: "Updated title",
        budget: "800000",
        sector: "Agriculture",
        proponent_name: "Updated Proponent",
        analysis_date: new Date("2026-02-20T00:00:00.000Z"),
      });
    });
  });

  describe("findManyMinimal", () => {
    it("should query only the latest 5 projects in descending created_at order", async () => {
      prismaMock.project.findMany.mockResolvedValue([]);

      await repository.findManyMinimal();

      expect(prismaMock.project.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: { created_at: "desc" },
          take: 5,
        }),
      );
    });
  });
});
