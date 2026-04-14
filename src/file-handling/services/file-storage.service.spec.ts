import * as path from "path";
import * as fs from "fs/promises";
import { FileStorageService } from "@/file-handling/services/file-storage.service";

jest.mock("fs/promises", () => ({
  access: jest.fn(),
  mkdir: jest.fn(),
  writeFile: jest.fn(),
  readFile: jest.fn(),
  unlink: jest.fn(),
}));

describe("FileStorageService", () => {
  let service: FileStorageService;

  beforeEach(() => {
    (fs.access as jest.Mock).mockResolvedValue(undefined);
    (fs.mkdir as jest.Mock).mockResolvedValue(undefined);
    (fs.writeFile as jest.Mock).mockResolvedValue(undefined);
    (fs.readFile as jest.Mock).mockResolvedValue(Buffer.from("data"));
    (fs.unlink as jest.Mock).mockResolvedValue(undefined);

    service = new FileStorageService();
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.clearAllMocks();
  });

  describe("generateUniqueFilename", () => {
    it("generates filename with document type and timestamp", () => {
      jest.spyOn(Date, "now").mockReturnValue(1700000000000);

      const result = service.generateUniqueFilename(
        "PROJECT_PROPOSAL",
        "my proposal.pdf",
      );

      expect(result).toBe("PROJECT_PROPOSAL_1700000000000_my_proposal.pdf");
    });

    it("sanitizes unsafe filename characters", () => {
      jest.spyOn(Date, "now").mockReturnValue(1700000000000);

      const result = service.generateUniqueFilename(
        "TNA",
        "tna@#(final)!.docx",
      );

      expect(result).toBe("TNA_1700000000000_tna___final__.docx");
    });
  });

  describe("getStoragePath", () => {
    it("returns path under uploads directory", () => {
      const result = service.getStoragePath("file.pdf");

      expect(result).toContain(path.join("uploads", "file.pdf"));
    });
  });

  describe("validateAndResolvePath", () => {
    it("resolves valid token to safe absolute path", () => {
      const resolved = service.validateAndResolvePath("safe-token.pdf");

      expect(path.isAbsolute(resolved)).toBe(true);
      expect(path.basename(resolved)).toBe("safe-token.pdf");
    });

    it("throws for tokens with forward slash", () => {
      expect(() => service.validateAndResolvePath("bad/token.pdf")).toThrow(
        "Invalid file token: path separators not allowed",
      );
    });

    it("throws for tokens with backslash", () => {
      expect(() => service.validateAndResolvePath("bad\\token.pdf")).toThrow(
        "Invalid file token: path separators not allowed",
      );
    });

    it("throws for tokens with traversal sequence", () => {
      expect(() => service.validateAndResolvePath("../token.pdf")).toThrow(
        "Invalid file token: path separators not allowed",
      );
    });
  });

  describe("filesystem operations", () => {
    it("saveFile delegates to fs.writeFile", async () => {
      const buffer = Buffer.from("x");
      await service.saveFile("/uploads/file.pdf", buffer);

      expect(fs.writeFile).toHaveBeenCalledWith("/uploads/file.pdf", buffer);
    });

    it("readFile delegates to fs.readFile", async () => {
      const expected = Buffer.from("content");
      (fs.readFile as jest.Mock).mockResolvedValue(expected);

      const result = await service.readFile("/uploads/file.pdf");

      expect(fs.readFile).toHaveBeenCalledWith("/uploads/file.pdf");
      expect(result).toEqual(expected);
    });

    it("deleteFile delegates to fs.unlink", async () => {
      await service.deleteFile("/uploads/file.pdf");

      expect(fs.unlink).toHaveBeenCalledWith("/uploads/file.pdf");
    });
  });
});
