// mail.service.ts
import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { MailtrapClient } from "mailtrap";

@Injectable()
export class MailService {
  private client: MailtrapClient;
  private isSandbox: boolean;
  private frontendUrl: string;

  constructor(private readonly configService: ConfigService) {
    this.isSandbox =
      this.configService.get<string>("MAILTRAP_USE_SANDBOX") === "true";

    const apiKey = this.configService.getOrThrow<string>("MAILTRAP_API_KEY");
    const inboxIdRaw = this.configService.get<string>("MAILTRAP_INBOX_ID");

    this.frontendUrl =
      this.configService.get<string>("CORS_ORIGIN") || "http://localhost:3000";

    this.client = new MailtrapClient({
      token: apiKey,
      sandbox: this.isSandbox,
      testInboxId:
        this.isSandbox && inboxIdRaw ? Number(inboxIdRaw) : undefined,
    });
  }

  async sendVerificationEmail(email: string, token: string) {
    const url = `${this.frontendUrl}/verify?token=${token}`;

    return this.client.send({
      from: {
        name: "Your App",
        email: this.isSandbox
          ? "sandbox@example.com"
          : "no-reply@yourdomain.com",
      },
      to: [{ email }],
      subject: this.isSandbox
        ? "[SANDBOX] Verify your account"
        : "Verify your account",
      text: `Click here to verify your account: ${url}`,
      html: `
        <h2>Welcome!</h2>
        <p>Please verify your account by clicking below:</p>
        <a href="${url}" style="
          display:inline-block;
          padding:10px 20px;
          background:#4CAF50;
          color:white;
          text-decoration:none;
          border-radius:5px;
        ">Verify Email</a>
      `,
    });
  }
}
