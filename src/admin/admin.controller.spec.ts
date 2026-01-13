import { Test, TestingModule } from "@nestjs/testing";
import { AdminController } from "./admin.controller";
import { AdminService } from "./admin.service";

describe("AdminController", () => {
  let controller: AdminController;
  let service: AdminService;

  const mockUsers = [{ id: "1", email: "admin@test.com" }];

  const mockAdminService = {
    getUsers: jest.fn().mockResolvedValue(mockUsers),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AdminController],
      providers: [{ provide: AdminService, useValue: mockAdminService }],
    }).compile();

    controller = module.get<AdminController>(AdminController);
    service = module.get<AdminService>(AdminService);
  });

  it("should return users from AdminService", async () => {
    const result = await controller.getUsers();

    expect(service.getUsers).toHaveBeenCalled();
    expect(result).toEqual(mockUsers);
  });
});
