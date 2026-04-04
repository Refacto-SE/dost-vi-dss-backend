import {
  Injectable,
  BadRequestException,
  UnauthorizedException,
  InternalServerErrorException,
  NotFoundException,
  Logger,
} from "@nestjs/common";
import * as bcrypt from "bcrypt";
import { randomInt } from "crypto";
import { PrismaService } from "@/prisma/prisma.service";
import { Prisma } from "@/generated/prisma/client";
import { MailService } from "@/users/mail/mail.service";
import { TEMP_PASSWORD_DEADLINE_HOURS } from "@/users/constants/temp-password-deadline.constants";
import { USER_STATUS } from "@/common/constants";

/**
 * Service responsible for user password management operations.
 *
 * Handles:
 * - Temporary password generation
 * - Password hashing and comparison
 * - Password change flows
 * - Temporary password resend logic
 */
@Injectable()
export class UserPasswordService {
  private readonly logger = new Logger(UserPasswordService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mailService: MailService,
  ) {}

  /**
   * Generates a cryptographically secure temporary password.
   *
   * The generated password includes:
   * - At least one uppercase letter
   * - At least one lowercase letter
   * - At least one number
   * - At least one symbol
   *
   * @param length - The length of the password (default: 12)
   * @returns A secure temporary password string
   */
  generateTemporaryPassword(length: number = 12): string {
    const uppercase = "ABCDEFGHJKLMNPQRSTUVWXYZ";
    const lowercase = "abcdefghijkmnopqrstuvwxyz";
    const numbers = "23456789";
    const symbols = "!@#$%^&*";
    const allChars = `${uppercase}${lowercase}${numbers}${symbols}`;

    const requiredChars = [
      uppercase[randomInt(uppercase.length)],
      lowercase[randomInt(lowercase.length)],
      numbers[randomInt(numbers.length)],
      symbols[randomInt(symbols.length)],
    ];

    const remaining = Array.from({ length: Math.max(length - 4, 0) }, () => {
      return allChars[randomInt(allChars.length)];
    });

    const passwordChars = [...requiredChars, ...remaining];

    // Fisher-Yates shuffle
    for (let i = passwordChars.length - 1; i > 0; i -= 1) {
      const j = randomInt(i + 1);
      [passwordChars[i], passwordChars[j]] = [
        passwordChars[j],
        passwordChars[i],
      ];
    }

    return passwordChars.join("");
  }

  /**
   * Hashes a password using bcrypt.
   *
   * @param password - The plain text password
   * @param rounds - The number of salt rounds (default: 10)
   * @returns The hashed password
   */
  async hashPassword(password: string, rounds: number = 10): Promise<string> {
    return bcrypt.hash(password, rounds);
  }

  /**
   * Compares a plain text password with a hashed password.
   *
   * @param plainPassword - The plain text password
   * @param hashedPassword - The hashed password
   * @returns True if passwords match, false otherwise
   */
  async comparePassword(
    plainPassword: string,
    hashedPassword: string,
  ): Promise<boolean> {
    return bcrypt.compare(plainPassword, hashedPassword);
  }

  /**
   * Calculates the password change deadline based on current time.
   *
   * @returns The deadline Date for password change
   */
  calculatePasswordChangeDeadline(): Date {
    return new Date(Date.now() + TEMP_PASSWORD_DEADLINE_HOURS * 60 * 60 * 1000);
  }

  /**
   * Changes a user's password after validating the current password.
   *
   * Also handles:
   * - Clearing temporary password flags
   * - Activating PENDING users upon successful password change
   *
   * @param userId - The user's ID
   * @param currentPassword - The current password for verification
   * @param newPassword - The new password to set
   * @throws NotFoundException if user doesn't exist
   * @throws BadRequestException if new password is same as current
   * @throws UnauthorizedException if current password is incorrect
   */
  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
  ): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException("User not found");
    }

    if (currentPassword === newPassword) {
      throw new BadRequestException(
        "New password must be different from the current password",
      );
    }

    const isMatch = await this.comparePassword(
      currentPassword,
      user.password_hash,
    );

    if (!isMatch) {
      throw new UnauthorizedException("Current password is incorrect");
    }

    const hashedPassword = await this.hashPassword(newPassword);

    const updateData: Prisma.UserUpdateInput = {
      password_hash: hashedPassword,
      password_must_change: false,
      password_change_deadline_at: null,
      temporary_password_issued_at: null,
    };

    if (user.status === USER_STATUS.PENDING) {
      updateData.status = USER_STATUS.ACTIVE;
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: updateData,
    });
  }

  /**
   * Resends a temporary password to an expired user.
   *
   * This method:
   * 1. Validates the user exists and is in EXPIRED status
   * 2. Generates a new temporary password
   * 3. Updates the user record with the new password
   * 4. Sends the temporary password via email
   * 5. Rolls back changes if email fails
   *
   * @param userId - The user's ID
   * @throws NotFoundException if user doesn't exist
   * @throws BadRequestException if user is not eligible for resend
   * @throws InternalServerErrorException if email fails to send
   */
  async resendTempPassword(userId: string): Promise<void> {
    let user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException("User not found");
    }

    const now = new Date();
    const isPendingButAlreadyExpired =
      user.status === USER_STATUS.PENDING &&
      user.password_must_change &&
      user.password_change_deadline_at != null &&
      user.password_change_deadline_at < now;

    if (isPendingButAlreadyExpired) {
      user = await this.prisma.user.update({
        where: { id: userId },
        data: { status: USER_STATUS.EXPIRED },
      });
    }

    if (user.status !== USER_STATUS.EXPIRED) {
      throw new BadRequestException(
        "User is not eligible for temporary password resend",
      );
    }

    const temporaryPassword = this.generateTemporaryPassword();
    const passwordHash = await this.hashPassword(temporaryPassword);
    const issuedAt = new Date();
    const passwordChangeDeadlineAt = this.calculatePasswordChangeDeadline();

    const previousState = {
      password_hash: user.password_hash,
      password_must_change: user.password_must_change,
      temporary_password_issued_at: user.temporary_password_issued_at,
      password_change_deadline_at: user.password_change_deadline_at,
      refresh_token: user.refresh_token,
      status: user.status,
    };

    await this.prisma.user.update({
      where: { id: userId },
      data: {
        password_hash: passwordHash,
        password_must_change: true,
        temporary_password_issued_at: issuedAt,
        password_change_deadline_at: passwordChangeDeadlineAt,
        refresh_token: null,
        status: USER_STATUS.PENDING,
      },
    });

    try {
      await this.mailService.sendTemporaryPasswordEmail(
        user.email,
        temporaryPassword,
        passwordChangeDeadlineAt,
        true,
      );
    } catch (error) {
      // Compensating rollback to keep account EXPIRED when email fails
      this.logger.error("Failed to send temporary password email:", error);
      await this.prisma.user.update({
        where: { id: userId },
        data: previousState,
      });

      throw new InternalServerErrorException(
        "Failed to send temporary password email. Account remains expired.",
      );
    }
  }

  /**
   * Creates temporary password data for a new user created by admin.
   *
   * @returns Object containing temporary password details
   */
  async createTemporaryPasswordData(): Promise<{
    temporaryPassword: string;
    passwordHash: string;
    passwordChangeDeadlineAt: Date;
    issuedAt: Date;
  }> {
    const temporaryPassword = this.generateTemporaryPassword();
    const passwordHash = await this.hashPassword(temporaryPassword);
    const passwordChangeDeadlineAt = this.calculatePasswordChangeDeadline();
    const issuedAt = new Date();

    return {
      temporaryPassword,
      passwordHash,
      passwordChangeDeadlineAt,
      issuedAt,
    };
  }
}
