import { Test, TestingModule } from "@nestjs/testing";
import { UsersService } from "@/users/users.service";
import { PrismaService } from "@/prisma/prisma.service";

describe("UsersService", () => {
  let service: UsersService;

  const prismaMock = {
    user: {
      count: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    evaluation: {
      count: jest.fn(),
      groupBy: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  it("should return users summary", async () => {
    prismaMock.user.count
      .mockResolvedValueOnce(10) // totalUsers
      .mockResolvedValueOnce(3) // totalAdministrators
      .mockResolvedValueOnce(7); // totalEvaluators
    prismaMock.evaluation.count.mockResolvedValue(15);

    const result = await service.getUsersSummary();

    expect(prismaMock.user.count).toHaveBeenCalledTimes(3);
    expect(prismaMock.evaluation.count).toHaveBeenCalledTimes(1);
    expect(result).toEqual({
      total_users: 10,
      total_administrators: 3,
      total_evaluators: 7,
      total_evaluations: 15,
    });
  });

  it("should return all users with evaluation_count", async () => {
    prismaMock.user.findMany.mockResolvedValue([
      {
        id: "1",
        name: "Admin",
        email: "admin@test.com",
        role: "ADMIN",
        status: "ACTIVE",
      },
      {
        id: "2",
        name: "Evaluator",
        email: "eval@test.com",
        role: "EVALUATOR",
        status: "ACTIVE",
      },
    ]);

    prismaMock.user.count.mockResolvedValue(2);

    prismaMock.evaluation.groupBy.mockResolvedValue([
      { evaluator_id: "2", _count: { evaluator_id: 5 } },
    ]);

    const result = await service.getAllUsers({}, 1, 10);

    expect(prismaMock.user.findMany).toHaveBeenCalled();
    expect(prismaMock.user.count).toHaveBeenCalled();
    expect(prismaMock.evaluation.groupBy).toHaveBeenCalled();

    expect(result).toEqual({
      data: [
        {
          id: "1",
          name: "Admin",
          email: "admin@test.com",
          role: "ADMIN",
          status: "ACTIVE",
          evaluation_count: 0,
        },
        {
          id: "2",
          name: "Evaluator",
          email: "eval@test.com",
          role: "EVALUATOR",
          status: "ACTIVE",
          evaluation_count: 5,
        },
      ],
      meta: {
        page: 1,
        limit: 10,
        itemCount: 2,
        totalCount: 2,
        pageCount: 1,
        hasPreviousPage: false,
        hasNextPage: false,
      },
    });
  });
});
