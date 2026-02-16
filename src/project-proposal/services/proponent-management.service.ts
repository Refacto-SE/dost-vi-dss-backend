import { Injectable } from "@nestjs/common";
import { ProponentRepository } from "@/project-proposal/repositories";
import { ProponentDto } from "../dto/proponent.dto";

/**
 * Service for proponent management.
 * Handles proponent creation and lookup.
 */
@Injectable()
export class ProponentManagementService {
  constructor(private proponentRepo: ProponentRepository) {}

  createProponent(data: ProponentDto): Promise<ProponentDto> {
    return this.proponentRepo.create(data);
  }
}
