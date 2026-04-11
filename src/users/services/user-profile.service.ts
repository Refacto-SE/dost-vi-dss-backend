import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from "@nestjs/common";
import { Prisma } from "@/generated/prisma/client";
import { UserStatus } from "@/generated/prisma/enums";
import { UsersRepository } from "@/users/repositories";
import { UserPasswordHelperService } from "@/users/services/user-password-helper.service";

@Injectable()
export class UserProfileService {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly passwordHelper: UserPasswordHelperService,
  ) {}

  async update(
    id: string,
    data: Partial<{
      name: string;
      password_hash: string;
      password_must_change: boolean;
      is_first_login: boolean;
      password_change_deadline_at: Date | null;
      temporary_password_issued_at: Date | null;
    }>,
  ) {
    const user = await this.usersRepository.findOneById(id);

    if (!user) {
      throw new NotFoundException(`User with id ${id} not found`);
    }

    return this.usersRepository.updateUserById(id, data);
  }

  async completeTour(userId: string) {
    const user = await this.usersRepository.findUserTourInfoById(userId);

    if (!user) {
      throw new NotFoundException("User not found");
    }

    if (!user.is_first_login) {
      return;
    }

    await this.usersRepository.updateUserById(userId, {
      is_first_login: false,
    });
  }

  async changeProfileInfo(
    userId: string,
    newName?: string,
    newOffice?: string,
    newPosition?: string,
  ) {
    const user = await this.usersRepository.findOneById(userId);

    if (!user) {
      throw new NotFoundException("User not found");
    }

    const updateData: Prisma.UserUpdateInput = {};

    if (newName !== undefined && newName !== user.name) {
      updateData.name = newName;
    }

    if (newOffice !== undefined && newOffice !== user.office) {
      updateData.office = newOffice;
    }

    if (newPosition !== undefined && newPosition !== user.position) {
      updateData.position = newPosition;
    }

    if (Object.keys(updateData).length === 0) {
      throw new BadRequestException("No fields were changed");
    }

    await this.usersRepository.updateUserById(userId, updateData);
  }

  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
  ) {
    const user = await this.usersRepository.findOneById(userId);

    if (!user) {
      throw new NotFoundException("User not found");
    }

    if (currentPassword === newPassword) {
      throw new BadRequestException(
        "New password must be different from the current password",
      );
    }

    const isMatch = await this.passwordHelper.comparePassword(
      currentPassword,
      user.password_hash,
    );

    if (!isMatch) {
      throw new UnauthorizedException("Current password is incorrect");
    }

    const hashedPassword = await this.passwordHelper.hashPassword(newPassword);

    const updateData: Prisma.UserUpdateInput = {
      password_hash: hashedPassword,
      password_must_change: false,
      password_change_deadline_at: null,
      temporary_password_issued_at: null,
    };

    if (user.status === UserStatus.PENDING) {
      updateData.status = UserStatus.ACTIVE;
    }

    await this.usersRepository.updateUserById(userId, updateData);
  }
}
