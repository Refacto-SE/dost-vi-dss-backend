import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { UserAdminAccountService } from "@/users/services/user-admin-account.service";

@Injectable()
export class InitialAdminBootstrapService {
  private readonly logger = new Logger(InitialAdminBootstrapService.name);

  constructor(
    private readonly userAdminAccountService: UserAdminAccountService,
    private readonly configService: ConfigService,
  ) {}

  async ensureInitialAdmin(): Promise<void> {
    const email = this.configService.get<string>("INIT_ADMIN_EMAIL")?.trim();

    if (!email) {
      return;
    }

    const result = await this.userAdminAccountService.bootstrapInitialAdmin(
      this.configService.get<string>("INIT_ADMIN_NAME") ||
        "Initial Administrator",
      email,
      this.configService.get<string>("INIT_ADMIN_OFFICE") || "DOST Region VI",
      this.configService.get<string>("INIT_ADMIN_POSITION") ||
        "System Administrator",
    );

    if (!result.created) {
      this.logger.log(
        `Initial admin already exists for ${email}; skipping bootstrap.`,
      );
      return;
    }

    this.logger.log(
      `Initial admin account created for ${email} and temporary password email sent.`,
    );
  }
}
