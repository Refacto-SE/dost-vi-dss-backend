import { Test, TestingModule } from "@nestjs/testing";
import { UsersService } from "@/users/users.service";
import { PrismaService } from "@/prisma/prisma.service";
import { MailService } from "@/users/mail/mail.service";
import { UsersRepository } from "@/users/repositories";
import {
  UserAdminAccountService,
  UserMaintenanceService,
  UserPasswordHelperService,
  UserProfileService,
  UserReadService,
  UserWriteService,
} from "@/users/services";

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

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        UsersRepository,
        UserPasswordHelperService,
        UserReadService,
        UserProfileService,
        UserAdminAccountService,
        UserWriteService,
        UserMaintenanceService,
        { provide: PrismaService, useValue: prismaMock },
        {
          provide: MailService,
          useValue: {
            sendTemporaryPasswordEmail: jest.fn(),
          },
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

  it("should return profile info including is_first_login", async () => {
    prismaMock.user.findUnique.mockResolvedValueOnce({
      name: "Admin User",
      email: "admin@test.com",
      office: "DOST Regional Office",
      position: "Senior Evaluator",
      is_first_login: true,
    });

    const result = await service.getProfileInfo("user-1");

    expect(prismaMock.user.findUnique).toHaveBeenCalledWith({
      where: { id: "user-1" },
      select: {
        name: true,
        email: true,
        office: true,
        position: true,
        is_first_login: true,
      },
    });
    expect(result).toEqual({
      name: "Admin User",
      email: "admin@test.com",
      office: "DOST Regional Office",
      position: "Senior Evaluator",
      is_first_login: true,
    });
  });

  it("should set is_first_login to false when completing tour", async () => {
    prismaMock.user.findUnique.mockResolvedValueOnce({
      id: "user-1",
      is_first_login: true,
    });
    prismaMock.user.update.mockResolvedValueOnce({
      id: "user-1",
      is_first_login: false,
    });

    await service.completeTour("user-1");

    expect(prismaMock.user.findUnique).toHaveBeenCalledWith({
      where: { id: "user-1" },
      select: { id: true, is_first_login: true },
    });
    expect(prismaMock.user.update).toHaveBeenCalledWith({
      where: { id: "user-1" },
      data: { is_first_login: false },
    });
  });

  it("should not update when tour is already completed", async () => {
    prismaMock.user.findUnique.mockResolvedValueOnce({
      id: "user-1",
      is_first_login: false,
    });

    await service.completeTour("user-1");

    expect(prismaMock.user.findUnique).toHaveBeenCalledWith({
      where: { id: "user-1" },
      select: { id: true, is_first_login: true },
    });
    expect(prismaMock.user.update).not.toHaveBeenCalled();
  });
});
