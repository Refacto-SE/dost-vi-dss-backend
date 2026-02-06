import { Test, TestingModule } from "@nestjs/testing";
import { UsersService } from "@/users/users.service";
import { PrismaService } from "@/prisma/prisma.service";
import { UsersRepository } from "@/users/repositories";

describe("UsersService", () => {
  let service: UsersService;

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
        UsersService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: UsersRepository, useValue: prismaMock },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  it("should return users", async () => {
    const mockUsers = [{ id: "1", email: "test@test.com" }];

    prismaMock.user.findMany.mockResolvedValue(mockUsers);

    const result = await service.getUsers();

    expect(prismaMock.user.findMany).toHaveBeenCalled();
    expect(result).toEqual(mockUsers);
  });
});
