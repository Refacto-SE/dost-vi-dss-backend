import { Test, TestingModule } from "@nestjs/testing";
import { UsersController } from "@/users/users.controller";
import { UsersService } from "@/users/users.service";

describe("UsersController", () => {
  let controller: UsersController;
  let service: UsersService;

  const mockSummary = {
    totalUsers: 10,
    totalAdministrators: 3,
    totalEvaluators: 7,
    totalEvaluations: 15,
  };

  const mockUsers = [
    {
      id: "1",
      name: "Admin",
      email: "admin@test.com",
      role: "ADMIN",
      status: "ACTIVE",
      evaluatedProjectCount: 0,
    },
    {
      id: "2",
      name: "Evaluator",
      email: "eval@test.com",
      role: "EVALUATOR",
      status: "ACTIVE",
      evaluatedProjectCount: 5,
    },
  ];

  const mockUsersService = {
    getUsersSummary: jest.fn().mockResolvedValue(mockSummary),
    getAllUsers: jest.fn().mockResolvedValue(mockUsers),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [{ provide: UsersService, useValue: mockUsersService }],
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

  it("should return all users with evaluatedProjectCount", async () => {
    const result = await controller.getAllUsers();
    expect(service.getAllUsers).toHaveBeenCalled();
    expect(result).toEqual(mockUsers);
  });
});
