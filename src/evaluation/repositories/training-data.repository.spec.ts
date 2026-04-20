import { TrainingDataRepository } from "@/evaluation/repositories/training-data.repository";

describe("TrainingDataRepository", () => {
  const prisma = {
    training_Data: {
      count: jest.fn(),
      findMany: jest.fn(),
      updateMany: jest.fn(),
      create: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
  };

  let repository: TrainingDataRepository;

  beforeEach(() => {
    jest.clearAllMocks();
    repository = new TrainingDataRepository(prisma as any);
  });

  it("builds eligibility without project status gate (repayment OR feedback)", async () => {
    prisma.training_Data.count.mockResolvedValue(1);

    await repository.countEligibleUnincluded();

    expect(prisma.training_Data.count).toHaveBeenCalledTimes(1);

    const where = prisma.training_Data.count.mock.calls[0][0].where;

    expect(where.included_in_training).toBe(false);
    expect(where.project_status_snapshot).toBeUndefined();
    expect(where.AND?.[0]?.OR).toEqual(
      expect.arrayContaining([
        {
          repayment_rate_snapshot: { not: null },
        },
        expect.objectContaining({
          project: expect.objectContaining({
            project_sections: expect.objectContaining({
              some: expect.objectContaining({
                evaluations: expect.objectContaining({
                  some: expect.objectContaining({
                    feedbacks: expect.objectContaining({
                      some: expect.objectContaining({
                        marketing_label: { not: null },
                        technological_label: { not: null },
                        financial_label: { not: null },
                        management_label: { not: null },
                        socio_economic_label: { not: null },
                        environmental_label: { not: null },
                      }),
                    }),
                  }),
                }),
              }),
            }),
          }),
        }),
      ]),
    );
  });

  it("uses the same eligibility rule when fetching eligible rows", async () => {
    prisma.training_Data.findMany.mockResolvedValue([]);

    await repository.findEligibleForRetraining(10);

    expect(prisma.training_Data.findMany).toHaveBeenCalledTimes(1);

    const args = prisma.training_Data.findMany.mock.calls[0][0];
    expect(args.take).toBe(10);
    expect(args.orderBy).toEqual({ created_at: "asc" });
    expect(args.where.included_in_training).toBe(false);
    expect(args.where.project_status_snapshot).toBeUndefined();
  });
});
