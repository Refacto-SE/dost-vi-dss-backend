import { ConfigService } from "@nestjs/config";

import { MailService } from "./mail.service";

describe("MailService", () => {
  let service: MailService;
  let configService: { getOrThrow: jest.Mock };
  let sendMailMock: jest.Mock;
  let createTransporterSpy: jest.SpyInstance;

  beforeEach(() => {
    configService = {
      getOrThrow: jest.fn((key: string) => {
        if (key === "CORS_ORIGIN") return "http://localhost:5173";
        if (key === "USER_EMAIL") return "noreply@email.com";
        if (key === "GOOGLE_APP_PASSWORD") return "test-app-password";
        throw new Error(`Missing key: ${key}`);
      }),
    };

    service = new MailService(configService as unknown as ConfigService);

    sendMailMock = jest.fn().mockResolvedValue({ messageId: "message-1" });
    createTransporterSpy = jest
      .spyOn(service as any, "createTransporter")
      .mockResolvedValue({ sendMail: sendMailMock });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("sends deadline email and returns message id", async () => {
    const result = await service.sendTemporaryPasswordEmail(
      "  user@example.com  ",
      "TempPass123",
      new Date("2026-04-18T08:30:00.000Z"),
      false,
    );

    expect(result).toEqual({ messageId: "message-1" });
    expect(sendMailMock).toHaveBeenCalledTimes(1);

    const payload = sendMailMock.mock.calls[0][0];
    expect(payload.to).toBe("user@example.com");
    expect(payload.from).toBe('"DOST VI DSS" <noreply@email.com>');
    expect(payload.replyTo).toBe("noreply@email.com");
    expect(payload.subject).toBe("Your DOST VI DSS account is ready");
    expect(payload.text).toContain(
      "This temporary password expires in 3 days.",
    );
    expect(payload.text).toContain("Password change deadline:");
    expect(payload.html).toContain("An administrator created your account.");
    expect(payload.html).toContain("Go to Login");
  });

  it("sends resend email without deadline copy when deadline is null", async () => {
    await service.sendTemporaryPasswordEmail(
      "user@example.com",
      "TempPass123",
      null,
      true,
    );

    const payload = sendMailMock.mock.calls[0][0];
    expect(payload.text).toContain(
      "This temporary password does not expire until your first successful login.",
    );
    expect(payload.text).not.toContain("Password change deadline:");
    expect(payload.html).toContain(
      "An administrator resent your temporary password.",
    );
  });

  it("reuses transporter across multiple sends", async () => {
    await service.sendTemporaryPasswordEmail(
      "first@example.com",
      "TempPass123",
      null,
      false,
    );

    await service.sendTemporaryPasswordEmail(
      "second@example.com",
      "TempPass456",
      null,
      false,
    );

    expect(createTransporterSpy).toHaveBeenCalledTimes(1);
    expect(sendMailMock).toHaveBeenCalledTimes(2);
  });

  it("propagates sendMail errors", async () => {
    const smtpError = new Error("SMTP failed");
    sendMailMock.mockRejectedValueOnce(smtpError);
    const consoleErrorSpy = jest
      .spyOn(console, "error")
      .mockImplementation(() => undefined);

    await expect(
      service.sendTemporaryPasswordEmail(
        "user@example.com",
        "TempPass123",
        null,
        false,
      ),
    ).rejects.toThrow("SMTP failed");

    expect(consoleErrorSpy).toHaveBeenCalledWith("Email error:", smtpError);
  });
});
