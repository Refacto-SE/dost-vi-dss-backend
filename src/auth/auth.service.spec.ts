import { Test, TestingModule } from "@nestjs/testing";
import { AuthService } from "@/auth/auth.service";
import { UsersService } from "@/users/users.service";
import { JwtService } from "@nestjs/jwt";
import { ConfigService } from "@nestjs/config";

describe("AuthService", () => {
  let service: AuthService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: UsersService,
          useValue: {
            findOneByEmail: jest.fn(),
            findOneById: jest.fn(),
            createUser: jest.fn(),
            update: jest.fn(),
            verifyEmailToken: jest.fn(),
          },
        },
        JwtService,
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string) => {
              if (key === "JWT_ACCESS_SECRET") return "test-access-secret";
              if (key === "JWT_REFRESH_SECRET") return "test-refresh-secret";
              return null;
            }),
            getOrThrow: jest.fn((key: string) => {
              if (key === "JWT_ACCESS_SECRET") return "test-access-secret";
              if (key === "JWT_REFRESH_SECRET") return "test-refresh-secret";
              throw new Error(`Missing key: ${key}`);
            }),
          },
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it("should be defined", () => {
    expect(service).toBeDefined();
  });
});
