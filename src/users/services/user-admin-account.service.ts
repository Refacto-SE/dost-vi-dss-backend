import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { Role, UserStatus } from "@/generated/prisma/enums";
import { TEMP_PASSWORD_DEADLINE_HOURS } from "@/users/constants/temp-password-deadline.constants";
import { MailService } from "@/users/mail/mail.service";
import { UsersRepository } from "@/users/repositories";
import { UserPasswordHelperService } from "@/users/services/user-password-helper.service";

@Injectable()
export class UserAdminAccountService {
  private readonly logger = new Logger(UserAdminAccountService.name);

  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly mailService: MailService,
    private readonly passwordHelper: UserPasswordHelperService,
  ) {}

  async adminAddUser(
    name: string,
    email: string,
    role: Role,
    office: string,
    position: string,
  ) {
    const existingUser = await this.usersRepository.findOneByEmail(email);
    if (existingUser) {
      throw new ConflictException("Email already in use");
    }

    const temporaryPassword = this.passwordHelper.generateTemporaryPassword();
    const passwordChangeDeadlineAt = new Date(
      Date.now() + TEMP_PASSWORD_DEADLINE_HOURS * 60 * 60 * 1000,
    );

    const user = await this.usersRepository.createUser({
      name,
      email,
      password_hash: await this.passwordHelper.hashPassword(temporaryPassword),
      password_must_change: true,
      temporary_password_issued_at: new Date(),
      password_change_deadline_at: passwordChangeDeadlineAt,
      role,
      status: UserStatus.PENDING,
      office,
      position,
    });

    try {
      await this.mailService.sendTemporaryPasswordEmail(
        email,
        temporaryPassword,
        passwordChangeDeadlineAt,
        false,
      );
    } catch (error) {
      this.logger.error(
        `Failed to send temporary password email for ${email}; rolling back user creation.`,
        error instanceof Error ? error.stack : undefined,
      );

      try {
        await this.usersRepository.deleteUserById(user.id);
      } catch (rollbackError) {
        this.logger.error(
          `Rollback failed for user ${user.id} after email delivery failure.`,
          rollbackError instanceof Error ? rollbackError.stack : undefined,
        );
      }

      throw new InternalServerErrorException(
        "Failed to send temporary password email. User creation has been rolled back.",
      );
    }

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
      office: user.office,
      position: user.position,
    };
  }

  async bootstrapInitialAdmin(
    name: string,
    email: string,
    office: string,
    position: string,
  ) {
    const existingUser = await this.usersRepository.findOneByEmail(email);
    if (existingUser) {
      return {
        created: false,
        userId: existingUser.id,
      };
    }

    const temporaryPassword = this.passwordHelper.generateTemporaryPassword();

    const user = await this.usersRepository.createUser({
      name,
      email,
      password_hash: await this.passwordHelper.hashPassword(temporaryPassword),
      password_must_change: true,
      temporary_password_issued_at: new Date(),
      password_change_deadline_at: null,
      role: Role.ADMIN,
      status: UserStatus.PENDING,
      office,
      position,
    });

    try {
      await this.mailService.sendTemporaryPasswordEmail(
        email,
        temporaryPassword,
        null,
        false,
      );
    } catch (error) {
      this.logger.error(
        `Failed to send bootstrap temporary password email for ${email}; rolling back user creation.`,
        error instanceof Error ? error.stack : undefined,
      );

      try {
        await this.usersRepository.deleteUserById(user.id);
      } catch (rollbackError) {
        this.logger.error(
          `Rollback failed for bootstrap user ${user.id} after email delivery failure.`,
          rollbackError instanceof Error ? rollbackError.stack : undefined,
        );
      }

      throw new InternalServerErrorException(
        "Failed to send bootstrap temporary password email. Initial admin creation has been rolled back.",
      );
    }

    return {
      created: true,
      userId: user.id,
    };
  }

  async updateUserStatus(userId: string, updatedStatus: UserStatus) {
    const user = await this.usersRepository.findStatusViewById(userId);

    if (!user) {
      throw new NotFoundException("User not found");
    }

    if (user.status === updatedStatus) {
      return user;
    }

    if (updatedStatus === UserStatus.DEACTIVATED) {
      return this.usersRepository.executeDeactivationWithSessionRevoke(userId);
    }

    return this.usersRepository.updateStatusViewById(userId, updatedStatus);
  }

  async removeUser(userId: string) {
    const user = await this.usersRepository.findOneById(userId);

    if (!user) {
      throw new NotFoundException("User not found");
    }

    await this.usersRepository.deleteUserWithStatusViewById(userId);
  }

  async resendTempPassword(userId: string) {
    let user = await this.usersRepository.findOneById(userId);

    if (!user) {
      throw new NotFoundException("User not found");
    }

    const now = new Date();
    const isPendingButAlreadyExpired =
      user.status === UserStatus.PENDING &&
      user.password_must_change &&
      user.password_change_deadline_at != null &&
      user.password_change_deadline_at < now;

    if (isPendingButAlreadyExpired) {
      user = await this.usersRepository.updateUserById(userId, {
        status: UserStatus.EXPIRED,
      });
    }

    if (user.status !== UserStatus.EXPIRED) {
      throw new BadRequestException(
        "User is not eligible for temporary password resend",
      );
    }

    const temporaryPassword = this.passwordHelper.generateTemporaryPassword();
    const passwordHash =
      await this.passwordHelper.hashPassword(temporaryPassword);
    const issuedAt = new Date();
    const passwordChangeDeadlineAt = new Date(
      Date.now() + TEMP_PASSWORD_DEADLINE_HOURS * 60 * 60 * 1000,
    );

    const previousState = {
      password_hash: user.password_hash,
      password_must_change: user.password_must_change,
      temporary_password_issued_at: user.temporary_password_issued_at,
      password_change_deadline_at: user.password_change_deadline_at,
      status: user.status,
    };

    await this.usersRepository.updateUserById(userId, {
      password_hash: passwordHash,
      password_must_change: true,
      temporary_password_issued_at: issuedAt,
      password_change_deadline_at: passwordChangeDeadlineAt,
      status: UserStatus.PENDING,
    });

    await this.usersRepository.revokeActiveSessionsByUserId(userId);

    try {
      await this.mailService.sendTemporaryPasswordEmail(
        user.email,
        temporaryPassword,
        passwordChangeDeadlineAt,
        true,
      );
    } catch (error) {
      console.error("Failed to send temporary password email:", error);
      await this.usersRepository.updateUserById(userId, previousState);

      throw new InternalServerErrorException(
        "Failed to send temporary password email. Account remains expired.",
      );
    }
  }

  async adminResetPassword(userId: string) {
    const user = await this.usersRepository.findOneById(userId);

    if (!user) {
      throw new NotFoundException("User not found");
    }

    const eligibleStatuses: UserStatus[] = [
      UserStatus.ACTIVE,
      UserStatus.DEACTIVATED,
    ];
    if (!eligibleStatuses.includes(user.status)) {
      throw new BadRequestException(
        "Password reset is only available for active or deactivated users",
      );
    }

    const temporaryPassword = this.passwordHelper.generateTemporaryPassword();
    const passwordHash =
      await this.passwordHelper.hashPassword(temporaryPassword);
    const issuedAt = new Date();
    const passwordChangeDeadlineAt = new Date(
      Date.now() + TEMP_PASSWORD_DEADLINE_HOURS * 60 * 60 * 1000,
    );

    const previousState = {
      password_hash: user.password_hash,
      password_must_change: user.password_must_change,
      temporary_password_issued_at: user.temporary_password_issued_at,
      password_change_deadline_at: user.password_change_deadline_at,
    };

    await this.usersRepository.updateUserById(userId, {
      password_hash: passwordHash,
      password_must_change: true,
      temporary_password_issued_at: issuedAt,
      password_change_deadline_at: passwordChangeDeadlineAt,
    });

    await this.usersRepository.revokeActiveSessionsByUserId(userId);

    try {
      await this.mailService.sendTemporaryPasswordEmail(
        user.email,
        temporaryPassword,
        passwordChangeDeadlineAt,
        true,
      );
    } catch (error) {
      this.logger.error(
        "Failed to send admin reset password email:",
        error instanceof Error ? error.stack : undefined,
      );
      await this.usersRepository.updateUserById(userId, previousState);

      throw new InternalServerErrorException(
        "Failed to send reset password email. Password has not been changed.",
      );
    }
  }
}
