import { Test, TestingModule } from "@nestjs/testing";
import { AdminService } from "./admin.service";
import { PrismaService } from "../prisma/prisma.service";

describe("AdminService", () => {
  let service: AdminService;

  const prismaMock = {
    user: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminService,
        {
          provide: PrismaService,
          useValue: prismaMock,
        },
      ],
    }).compile();

    service = module.get<AdminService>(AdminService);
  });

  it("should return users", async () => {
    const mockUsers = [{ id: "1", email: "test@test.com" }];

    prismaMock.user.findMany.mockResolvedValue(mockUsers);

    const result = await service.getUsers();

    expect(prismaMock.user.findMany).toHaveBeenCalled();
    expect(result).toEqual(mockUsers);
  });
});
