import { Role, UserStatus } from "@/generated/prisma/enums";

export class UsersSummaryDto {
  totalUsers!: number;
  totalAdministrators!: number;
  totalEvaluators!: number;
  totalEvaluations!: number;
}

export class AllUsersDto {
  id!: string;
  name!: string;
  email!: string;
  role!: Role;
  status!: UserStatus;
  evaluation_count!: number;
}
