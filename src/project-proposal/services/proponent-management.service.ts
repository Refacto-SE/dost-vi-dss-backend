import { Injectable } from "@nestjs/common";
import { ProponentRepository } from "@/project-proposal/repositories";

/**
 * Service for proponent management.
 * Handles proponent creation and lookup.
 */
@Injectable()
export class ProponentManagementService {
  constructor(private proponentRepo: ProponentRepository) {}

  /**
   * Create a placeholder proponent for initial project creation
   */
  async createPlaceholderProponent() {
    return this.proponentRepo.create({
      name: "Pending Extraction",
      email: "pending@extraction.temp",
      address: "Pending Extraction",
      contact_number: "Pending",
    });
  }

  /**
   * Find or create a proponent based on extracted data
   */
  async findOrCreateProponent(extractedProponent: {
    name: string;
    email: string;
    contact_number: string;
    address: string;
  }) {
    let proponent = await this.proponentRepo.findByEmail(
      extractedProponent.email,
    );

    if (!proponent) {
      proponent = await this.proponentRepo.create({
        name: extractedProponent.name,
        email: extractedProponent.email,
        contact_number: extractedProponent.contact_number,
        address: extractedProponent.address,
      });
    }

    return proponent;
  }
}
