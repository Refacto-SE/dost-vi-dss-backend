import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";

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
  async findByEmail(email: string) {
    return this.prisma.proponent.findFirst({
      where: { email },
    });
  }

  /**
   * Create a new proponent
   */
  async create(data: {
    name: string;
    email: string;
    contact_number: string;
    address: string;
  }) {
    return this.prisma.proponent.create({
      data,
    });
  }
}
