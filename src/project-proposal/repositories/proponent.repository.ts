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
   * Create a new proponent
   */
  async create(data: ProponentDto, tx?: Prisma.TransactionClient) {
    const client = tx || this.prisma;
    return client.proponent.create({
      data,
    });
  }
}
