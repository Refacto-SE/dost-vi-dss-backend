import { Logger } from "@nestjs/common";
import * as fs from "fs";
import { FileCleanupService } from "@/file-handling/services/file-cleanup.service";

jest.mock("fs", () => ({
  existsSync: jest.fn(),
  readdirSync: jest.fn(),
  statSync: jest.fn(),
  unlinkSync: jest.fn(),
}));

describe("FileCleanupService", () => {
  let service: FileCleanupService;

  beforeEach(() => {
    service = new FileCleanupService();
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe("cleanupOrphanedFiles", () => {
    it("returns early when uploads directory does not exist", () => {
      const warnSpy = jest.spyOn(Logger.prototype, "warn").mockImplementation();
      (fs.existsSync as jest.Mock).mockReturnValue(false);

      service.cleanupOrphanedFiles();

      expect(fs.readdirSync).not.toHaveBeenCalled();
      expect(warnSpy).toHaveBeenCalled();
    });

    it("deletes only files older than 24 hours and skips directories", () => {
      const fixedNow = 1_700_000_000_000;
      jest.spyOn(Date, "now").mockReturnValue(fixedNow);

      (fs.existsSync as jest.Mock).mockReturnValue(true);
      (fs.readdirSync as jest.Mock).mockReturnValue([
        "old.pdf",
        "new.pdf",
        "folder",
      ]);

      (fs.statSync as jest.Mock).mockImplementation((filePath: string) => {
        if (filePath.includes("old.pdf")) {
          return {
            isDirectory: () => false,
            mtimeMs: fixedNow - 25 * 60 * 60 * 1000,
          };
        }
        if (filePath.includes("new.pdf")) {
          return {
            isDirectory: () => false,
            mtimeMs: fixedNow - 2 * 60 * 60 * 1000,
          };
        }
        return {
          isDirectory: () => true,
          mtimeMs: fixedNow - 25 * 60 * 60 * 1000,
        };
      });

      service.cleanupOrphanedFiles();

      expect(fs.unlinkSync).toHaveBeenCalledTimes(1);
      expect((fs.unlinkSync as jest.Mock).mock.calls[0][0]).toContain(
        "old.pdf",
      );
    });

    it("continues processing when one file operation fails", () => {
      const errorSpy = jest
        .spyOn(Logger.prototype, "error")
        .mockImplementation();
      const fixedNow = 1_700_000_000_000;
      jest.spyOn(Date, "now").mockReturnValue(fixedNow);

      (fs.existsSync as jest.Mock).mockReturnValue(true);
      (fs.readdirSync as jest.Mock).mockReturnValue(["broken.pdf", "old.pdf"]);

      (fs.statSync as jest.Mock).mockImplementation((filePath: string) => {
        if (filePath.includes("broken.pdf")) {
          throw new Error("stat failed");
        }
        return {
          isDirectory: () => false,
          mtimeMs: fixedNow - 25 * 60 * 60 * 1000,
        };
      });

      service.cleanupOrphanedFiles();

      expect(fs.unlinkSync).toHaveBeenCalledTimes(1);
      expect(errorSpy).toHaveBeenCalled();
    });
  });

  describe("triggerManualCleanup", () => {
    it("returns informative message when uploads directory is missing", () => {
      (fs.existsSync as jest.Mock).mockReturnValue(false);

      const result = service.triggerManualCleanup();

      expect(result).toEqual({
        deleted: 0,
        errors: 0,
        message: "Upload directory does not exist",
      });
    });

    it("returns deleted count for orphaned files", () => {
      const fixedNow = 1_700_000_000_000;
      jest.spyOn(Date, "now").mockReturnValue(fixedNow);

      (fs.existsSync as jest.Mock).mockReturnValue(true);
      (fs.readdirSync as jest.Mock).mockReturnValue(["old.pdf", "new.pdf"]);
      (fs.statSync as jest.Mock).mockImplementation((filePath: string) => ({
        isDirectory: () => false,
        mtimeMs: filePath.includes("old.pdf")
          ? fixedNow - 25 * 60 * 60 * 1000
          : fixedNow - 30 * 60 * 1000,
      }));

      const result = service.triggerManualCleanup();

      expect(fs.unlinkSync).toHaveBeenCalledTimes(1);
      expect(result).toEqual({
        deleted: 1,
        errors: 0,
        message: "Cleaned up 1 orphaned file(s)",
      });
    });

    it("counts deletion errors and continues", () => {
      const errorSpy = jest
        .spyOn(Logger.prototype, "error")
        .mockImplementation();
      const fixedNow = 1_700_000_000_000;
      jest.spyOn(Date, "now").mockReturnValue(fixedNow);

      (fs.existsSync as jest.Mock).mockReturnValue(true);
      (fs.readdirSync as jest.Mock).mockReturnValue(["old.pdf", "old2.pdf"]);
      (fs.statSync as jest.Mock).mockReturnValue({
        isDirectory: () => false,
        mtimeMs: fixedNow - 25 * 60 * 60 * 1000,
      });
      (fs.unlinkSync as jest.Mock)
        .mockImplementationOnce(() => {
          throw new Error("delete failed");
        })
        .mockImplementationOnce(() => undefined);

      const result = service.triggerManualCleanup();

      expect(result).toEqual({
        deleted: 1,
        errors: 1,
        message: "Cleaned up 1 orphaned file(s)",
      });
      expect(errorSpy).toHaveBeenCalled();
    });
  });
});
