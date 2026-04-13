import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { Test, TestingModule } from "@nestjs/testing";
import { ConfigService } from "@nestjs/config";
import { InitialAdminBootstrapService } from "@/users/services/initial-admin-bootstrap.service";
import { UserAdminAccountService } from "@/users/services/user-admin-account.service";

type ConfigGetFn = (key: string) => string | undefined;
type BootstrapInitialAdminFn = (
  name: string,
  email: string,
  office: string,
  position: string,
) => Promise<{ created: boolean; userId: string }>;

describe("InitialAdminBootstrapService", () => {
  let service: InitialAdminBootstrapService;
  let userAdminAccountService: {
    bootstrapInitialAdmin: jest.MockedFunction<BootstrapInitialAdminFn>;
  };
  let configService: { get: jest.MockedFunction<ConfigGetFn> };

  beforeEach(async () => {
    userAdminAccountService = {
      bootstrapInitialAdmin: jest.fn<BootstrapInitialAdminFn>(),
    };

    configService = {
      get: jest.fn<ConfigGetFn>(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        InitialAdminBootstrapService,
        {
          provide: UserAdminAccountService,
          useValue: userAdminAccountService,
        },
        {
          provide: ConfigService,
          useValue: configService,
        },
      ],
    }).compile();

    service = module.get<InitialAdminBootstrapService>(
      InitialAdminBootstrapService,
    );
  });

  it("skips bootstrap when email is not set", async () => {
    configService.get.mockImplementation(() => undefined);

    await service.ensureInitialAdmin();

    expect(
      userAdminAccountService.bootstrapInitialAdmin,
    ).not.toHaveBeenCalled();
  });

  it("skips creation when bootstrap method returns existing user", async () => {
    configService.get.mockImplementation((key: string) => {
      if (key === "INIT_ADMIN_EMAIL") return "admin@dost.gov.ph";
      return undefined;
    });
    userAdminAccountService.bootstrapInitialAdmin.mockResolvedValue({
      created: false,
      userId: "existing-id",
    });

    await service.ensureInitialAdmin();

    expect(userAdminAccountService.bootstrapInitialAdmin).toHaveBeenCalledWith(
      "Initial Administrator",
      "admin@dost.gov.ph",
      "DOST Region VI",
      "System Administrator",
    );
  });

  it("creates initial admin via bootstrap method when email is set", async () => {
    configService.get.mockImplementation((key: string) => {
      if (key === "INIT_ADMIN_EMAIL") return "admin@dost.gov.ph";
      if (key === "INIT_ADMIN_NAME") return "Initial Administrator";
      if (key === "INIT_ADMIN_OFFICE") return "DOST Region VI";
      if (key === "INIT_ADMIN_POSITION") return "System Administrator";
      return undefined;
    });
    userAdminAccountService.bootstrapInitialAdmin.mockResolvedValue({
      created: true,
      userId: "new-id",
    });

    await service.ensureInitialAdmin();

    expect(userAdminAccountService.bootstrapInitialAdmin).toHaveBeenCalledWith(
      "Initial Administrator",
      "admin@dost.gov.ph",
      "DOST Region VI",
      "System Administrator",
    );
  });
});
