import { Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@/generated/prisma/client";
import { AllUsersDto } from "@/users/dto";
import {
  PaginatedResponseDto,
  PaginationParams,
} from "@/common/dto/pagination.dto";
import { UsersRepository } from "@/users/repositories";

@Injectable()
export class UserReadService {
  constructor(private readonly usersRepository: UsersRepository) {}

  async findOneByEmail(email: string) {
    return this.usersRepository.findOneByEmail(email);
  }

  async findOneById(id: string) {
    return this.usersRepository.findOneById(id);
  }

  async getProfileInfo(userId: string) {
    const user = await this.usersRepository.findUserProfileInfoById(userId);

    if (!user) {
      throw new NotFoundException("User not found");
    }

    return user;
  }

  async getUsersSummary() {
    const [totalUsers, totalAdministrators, totalEvaluators, totalEvaluations] =
      await Promise.all([
        this.usersRepository.countAllUsers(),
        this.usersRepository.countUsersByRole("ADMIN"),
        this.usersRepository.countUsersByRole("EVALUATOR"),
        this.usersRepository.countMetaEvaluations(),
      ]);

    return {
      total_users: totalUsers,
      total_administrators: totalAdministrators,
      total_evaluators: totalEvaluators,
      total_evaluations: totalEvaluations,
    };
  }

  async getAllUsers(
    pagination: PaginationParams,
    search?: string,
  ): Promise<PaginatedResponseDto<AllUsersDto>> {
    const page = pagination.page ?? 1;
    const limit = pagination.limit ?? 5;
    const skip = (page - 1) * limit;

    const query = search?.trim();

    const where: Prisma.UserWhereInput = {
      role: { in: ["ADMIN", "EVALUATOR"] },
      ...(query && {
        OR: [
          {
            name: {
              contains: query,
              mode: Prisma.QueryMode.insensitive,
            },
          },
          {
            email: {
              contains: query,
              mode: Prisma.QueryMode.insensitive,
            },
          },
        ],
      }),
    };

    const [users, total] = await Promise.all([
      this.usersRepository.findUsersForManagement(where, skip, limit),
      this.usersRepository.countUsersForManagement(where),
    ]);

    const evaluatorIds = users.map((user) => user.id);

    const evaluationCounts =
      await this.usersRepository.getDistinctEvaluationCountsByEvaluatorIds(
        evaluatorIds,
      );

    const countMap = new Map(
      evaluationCounts.map((e) => [e.evaluator_id, Number(e.count)]),
    );

    const data = users.map((user) => ({
      ...user,
      evaluation_count: countMap.get(user.id) ?? 0,
      created_at: user.created_at.toISOString(),
    }));

    const pageCount = Math.ceil(total / limit);

    return {
      data,
      meta: {
        page,
        limit,
        itemCount: data.length,
        totalCount: total,
        pageCount,
        hasPreviousPage: page > 1,
        hasNextPage: page < pageCount,
      },
    };
  }
}
