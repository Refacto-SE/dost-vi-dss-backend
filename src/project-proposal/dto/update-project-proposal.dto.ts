import { PartialType } from "@nestjs/mapped-types";
import { CreateProjectProposalDto } from "./create-project-proposal.dto";

export class UpdateProjectProposalDto extends PartialType(
  CreateProjectProposalDto,
) {}
