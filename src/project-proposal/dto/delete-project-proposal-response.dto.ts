import { ApiProperty } from "@nestjs/swagger";

export class DeleteProjectProposalResponseDto {
  @ApiProperty({
    description:
      "Message confirming successful deletion of the project proposal",
    example: "Project deleted successfully",
  })
  message!: string;
}
