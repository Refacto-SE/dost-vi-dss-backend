import "reflect-metadata";

import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";

import { FileResponseDto } from "./file-response.dto";

describe("FileResponseDto validation", () => {
  it("accepts valid payload", async () => {
    const dto = plainToInstance(FileResponseDto, {
      document_type: "PROJECT_PROPOSAL",
      filename: "proposal.pdf",
      file_token: "PROJECT_PROPOSAL_1738512000000_proposal.pdf",
      uploaded_at: new Date("2026-02-02T10:00:00.000Z"),
      file_type: "PDF",
    });

    await expect(validate(dto)).resolves.toHaveLength(0);
  });

  it("rejects invalid enum, string, and date fields", async () => {
    const dto = plainToInstance(FileResponseDto, {
      document_type: "INVALID_DOCUMENT",
      filename: 123,
      file_token: 456,
      uploaded_at: "not-a-date",
      file_type: "INVALID_FILE_TYPE",
    });

    const errors = await validate(dto);

    expect(errors.map((error) => error.property)).toEqual(
      expect.arrayContaining([
        "document_type",
        "filename",
        "file_token",
        "uploaded_at",
        "file_type",
      ]),
    );
  });
});
