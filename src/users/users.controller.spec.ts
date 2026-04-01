import { Test, TestingModule } from "@nestjs/testing";
import { UsersController } from "@/users/users.controller";
import { UsersService } from "@/users/users.service";
import { AuthService } from "@/auth/auth.service";

describe("UsersController", () => {
  let controller: UsersController;
  let service: UsersService;

  const mockSummary = {
    total_users: 10,
    total_administrators: 3,
    total_evaluators: 7,
    total_evaluations: 15,
  };

  const mockUsers = [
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
  ];

  const mockPaginatedUsers = {
    data: mockUsers,
    meta: {
      page: 1,
      limit: 10,
      itemCount: 2,
      totalCount: 2,
      pageCount: 1,
      hasPreviousPage: false,
      hasNextPage: false,
    },
  };

  const mockUsersService = {
    getUsersSummary: jest.fn().mockResolvedValue(mockSummary),
    getAllUsers: jest.fn().mockResolvedValue(mockPaginatedUsers),
  };

  const mockAuthService = {
    login: jest.fn(),
    setRefreshTokenCookie: jest.fn(),
    clearRefreshTokenCookie: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [
        { provide: UsersService, useValue: mockUsersService },
        { provide: AuthService, useValue: mockAuthService },
      ],
    }).compile();

    controller = module.get<UsersController>(UsersController);
    service = module.get<UsersService>(UsersService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it("should return users summary", async () => {
    const result = await controller.getUsersSummary();

    expect(service.getUsersSummary).toHaveBeenCalled();

    expect(result).toEqual(mockSummary);
  });

  it("should return all users with evaluation_count", async () => {
    const result = await controller.getAllUsers({
      page: 1,
      limit: 10,
      search: "admin",
    });

    expect(service.getAllUsers).toHaveBeenCalledWith(
      { page: 1, limit: 10 },
      "admin",
    );

    expect(result).toEqual(mockPaginatedUsers);
  });
});
