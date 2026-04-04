import { Test, TestingModule } from "@nestjs/testing";
import { UsersService } from "@/users/users.service";
import { UserPasswordService } from "@/users/user-password.service";
import { PrismaService } from "@/prisma/prisma.service";
import { MailService } from "@/users/mail/mail.service";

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
    },
    metaEvaluation: {
      count: jest.fn(),
    },
    $queryRaw: jest.fn(),
  };

  const userPasswordServiceMock = {
    generateTemporaryPassword: jest.fn().mockReturnValue("TempPass123!"),
    hashPassword: jest.fn().mockResolvedValue("hashedPassword"),
    comparePassword: jest.fn().mockResolvedValue(true),
    calculatePasswordChangeDeadline: jest.fn().mockReturnValue(new Date()),
    changePassword: jest.fn().mockResolvedValue(undefined),
    resendTempPassword: jest.fn().mockResolvedValue(undefined),
    createTemporaryPasswordData: jest.fn().mockResolvedValue({
      temporaryPassword: "TempPass123!",
      passwordHash: "hashedPassword",
      passwordChangeDeadlineAt: new Date(),
      issuedAt: new Date(),
    }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: PrismaService, useValue: prismaMock },
        {
          provide: MailService,
          useValue: {
            sendTemporaryPasswordEmail: jest.fn(),
          },
        },
        {
          provide: UserPasswordService,
          useValue: userPasswordServiceMock,
        },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  it("should return users summary", async () => {
    prismaMock.user.count
      .mockResolvedValueOnce(10)
      .mockResolvedValueOnce(3)
      .mockResolvedValueOnce(7);

    prismaMock.metaEvaluation.count.mockResolvedValue(15);

    const result = await service.getUsersSummary();

    expect(prismaMock.user.count).toHaveBeenCalledTimes(3);
    expect(prismaMock.metaEvaluation.count).toHaveBeenCalledTimes(1);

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
        created_at: new Date("2024-01-01T10:00:00.000Z"),
        office: "Head Office",
        position: "Administrator",
      },
      {
        id: "2",
        name: "Evaluator",
        email: "eval@test.com",
        role: "EVALUATOR",
        status: "ACTIVE",
        created_at: new Date("2024-01-02T10:00:00.000Z"),
        office: "Field Office",
        position: "Evaluator",
      },
    ]);

    prismaMock.user.count.mockResolvedValue(2);

    prismaMock.$queryRaw.mockResolvedValue([
      {
        evaluator_id: "2",
        count: BigInt(5),
      },
    ]);

    const result = await service.getAllUsers({ page: 1, limit: 10 }, "admin");

    expect(prismaMock.user.findMany).toHaveBeenCalled();
    expect(prismaMock.user.count).toHaveBeenCalled();
    expect(prismaMock.$queryRaw).toHaveBeenCalled();

    expect(result).toEqual({
      data: [
        {
          id: "1",
          name: "Admin",
          email: "admin@test.com",
          role: "ADMIN",
          status: "ACTIVE",
          office: "Head Office",
          position: "Administrator",
          evaluation_count: 0,
          created_at: "2024-01-01T10:00:00.000Z",
        },
        {
          id: "2",
          name: "Evaluator",
          email: "eval@test.com",
          role: "EVALUATOR",
          status: "ACTIVE",
          office: "Field Office",
          position: "Evaluator",
          evaluation_count: 5,
          created_at: "2024-01-02T10:00:00.000Z",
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
