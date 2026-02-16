import { Injectable } from "@nestjs/common";
import { PrismaService } from "@/prisma/prisma.service";
import { Prisma } from "@/generated/prisma/client";
import { ProponentDto } from "../dto";

/**
 * Repository for Proponent entity database operations.
 * Provides thin wrappers around Prisma queries.
 */
@Injectable()
export class ProponentRepository {
  constructor(private prisma: PrismaService) {}

  /**
   * Find proponent by email
   */
  async findByEmail(email: string, tx?: Prisma.TransactionClient) {
    const client = tx || this.prisma;
    return client.proponent.findFirst({
      where: { email },
    });
  }

  /**
   * Find proponent by email (transaction-aware alias for findUnique)
   */
  async findUniqueByEmail(email: string, tx?: Prisma.TransactionClient) {
    const client = tx || this.prisma;
    return client.proponent.findUnique({
      where: { email },
    });
  }

  /**
   * Create a new proponent
   */
  async create(data: ProponentDto, tx?: Prisma.TransactionClient) {
    const client = tx || this.prisma;
    return client.proponent.create({
      data,
    });
  }
}
