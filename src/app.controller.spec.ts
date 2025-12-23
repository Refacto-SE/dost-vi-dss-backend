import { Test, TestingModule } from "@nestjs/testing";
import { AppController } from "./app.controller";
import { AppService } from "./app.service";
import { PrismaService } from "./prisma/prisma.service";

describe("AppController", () => {
  let appController: AppController;

  // Mock PrismaService
  const mockPrismaService = {
    $queryRaw: jest.fn(),
    $connect: jest.fn(),
    $disconnect: jest.fn(),
  };

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [
        AppService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe("root", () => {
    it('should return "Hello World!"', () => {
      expect(appController.getHello()).toBe("Hello World!");
    });
  });

  describe("health", () => {
    it("should return ok when database is connected", async () => {
      mockPrismaService.$queryRaw.mockResolvedValue([
        { current_database: "test_db" },
      ]);

      const result = await appController.healthCheck();

      expect(result.status).toBe("ok");
      expect(result.database).toBe("connected");
      expect(mockPrismaService.$queryRaw).toHaveBeenCalled();
    });

    it("should return error when database connection fails", async () => {
      mockPrismaService.$queryRaw.mockRejectedValue(
        new Error("Connection failed"),
      );

      const result = await appController.healthCheck();

      expect(result.status).toBe("error");
      expect(result.database).toBe("disconnected");
      expect(result.error).toBe("Connection failed");
    });
  });
});
