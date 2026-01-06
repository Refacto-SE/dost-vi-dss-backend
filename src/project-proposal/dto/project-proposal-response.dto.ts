import { ProjectStatus } from "src/generated/prisma/enums";

export class ProjectProposalResponseDto {
  id!: string;
  proponent_id!: string;
  project_title!: string;
  status!: ProjectStatus;
  created_at!: Date;
  prediction_summary?: string | null;

  // Include proponent info if needed
  proponent?: {
    id: string;
    name: string;
    email: string;
    address: string;
    contact_number: string;
  };

  // Include sections if needed
  project_sections?: Array<{
    id: string;
    section_id: string;
    section: {
      id: string;
      name: string;
      description: string;
    };
  }>;

  // Include files if needed
  project_files?: Array<{
    id: string;
    filename: string;
    file_type: string;
    uploaded_at: Date;
  }>;

  constructor(partial: Partial<ProjectProposalResponseDto>) {
    Object.assign(this, partial);
  }
}
