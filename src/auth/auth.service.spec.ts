import { Test, TestingModule } from "@nestjs/testing";
import { AuthService } from "./auth.service";
import { JwtService } from "@nestjs/jwt";
<<<<<<< HEAD
import { UsersService } from "../users/users.service";
=======
>>>>>>> dda4eb9 (feat: add initial NestJS JWT authentication)

describe("AuthService", () => {
  let service: AuthService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
<<<<<<< HEAD
          provide: UsersService,
          useValue: {
            findOne: jest.fn(),
          },
        },
        {
=======
>>>>>>> dda4eb9 (feat: add initial NestJS JWT authentication)
          provide: JwtService,
          useValue: {
            sign: jest.fn().mockReturnValue("mockToken"),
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
