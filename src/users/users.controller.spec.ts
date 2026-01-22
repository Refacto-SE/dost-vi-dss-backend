import { Test, TestingModule } from "@nestjs/testing";
import { UsersController } from "@/users/users.controller";
import { UsersService } from "@/users/users.service";

describe("UsersController", () => {
  let controller: UsersController;
  let service: UsersService;

  const mockUsers = [{ id: "1", email: "admin@test.com" }];

  const mockUsersService = {
    getUsers: jest.fn().mockResolvedValue(mockUsers),
  };
  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [{ provide: UsersService, useValue: mockUsersService }],
    }).compile();

    controller = module.get<UsersController>(UsersController);
    service = module.get<UsersService>(UsersService);
  });

  it("should return users from UsersService", async () => {
    const result = await controller.getUsers();

    expect(service.getUsers).toHaveBeenCalled();
    expect(result).toEqual(mockUsers);
  });
});
