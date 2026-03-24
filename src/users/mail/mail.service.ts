// mail.service.ts
import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";

type SendMailInput = {
  from: string;
  to: string;
  subject: string;
  text: string;
  html: string;
  replyTo: string;
};

type SendMailInfo = {
  messageId: string;
};

type TransporterLike = {
  sendMail(mail: SendMailInput): Promise<SendMailInfo>;
};

type NodemailerLike = {
  createTransport(options: {
    service: string;
    auth: {
      user?: string;
      pass?: string;
    };
  }): TransporterLike;
};

async function getNodemailer() {
  const nodemailerModule = (await import("nodemailer")) as {
    default?: unknown;
  };

  return (nodemailerModule.default ?? nodemailerModule) as NodemailerLike;
}

// @Injectable()
// export class MailService {
//   private client: MailtrapClient;
//   private isSandbox: boolean;
//   private frontendUrl: string;

//   constructor(private readonly configService: ConfigService) {
//     this.isSandbox =
//       this.configService.get<string>("MAILTRAP_USE_SANDBOX") === "true";

//     const apiKey = this.configService.getOrThrow<string>("MAILTRAP_API_KEY");
//     const inboxIdRaw = this.configService.get<string>("MAILTRAP_INBOX_ID");

//     this.frontendUrl =
//       this.configService.get<string>("CORS_ORIGIN") || "http://localhost:3000";

//     this.client = new MailtrapClient({
//       token: apiKey,
//       sandbox: this.isSandbox,
//       testInboxId:
//         this.isSandbox && inboxIdRaw ? Number(inboxIdRaw) : undefined,
//     });
//   }

//   async sendVerificationEmail(email: string, token: string) {
//     const url = `${this.frontendUrl}/verify?token=${token}`;

//     return this.client.send({
//       from: {
//         name: "Your App",
//         email: this.isSandbox
//           ? "sandbox@example.com"
//           : "no-reply@yourdomain.com",
//       },
//       to: [{ email }],
//       subject: this.isSandbox
//         ? "[SANDBOX] Verify your account"
//         : "Verify your account",
//       text: `Click here to verify your account: ${url}`,
//       html: `
//         <h2>Welcome!</h2>
//         <p>Please verify your account by clicking below:</p>
//         <a href="${url}" style="
//           display:inline-block;
//           padding:10px 20px;
//           background:#4CAF50;
//           color:white;
//           text-decoration:none;
//           border-radius:5px;
//         ">Verify Email</a>
//       `,
//     });
//   }
// }
@Injectable()
export class MailService {
  private readonly transporterPromise: Promise<TransporterLike>;

  constructor(private readonly configService: ConfigService) {
    this.transporterPromise = this.createTransporter();
  }

  private async createTransporter() {
    const nodemailer = await getNodemailer();
    const emailUser = this.configService.get<string>("USER_EMAIL");
    const emailPass = this.configService.get<string>("GOOGLE_APP_PASSWORD");

    return nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: emailUser,
        pass: emailPass,
      },
    });
  }

  async sendTemporaryPasswordEmail(
    email: string,
    password: string,
    passwordChangeDeadlineAt: Date,
  ) {
    const frontendUrl = this.configService.get<string>("CORS_ORIGIN");
    const senderEmail = this.configService.getOrThrow<string>("USER_EMAIL");

    const url = `${frontendUrl}/login`;
    const subject = "Your DOST VI DSS account is ready";
    const formattedDeadline = passwordChangeDeadlineAt.toLocaleString("en-PH", {
      year: "numeric",
      month: "long",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
      timeZone: "Asia/Manila",
    });
    const text = [
      "Welcome to DOST VI DSS,",
      "",
      `Temporary password: ${password}`,
      "",
      "Login here:",
      url,
      "",
      `Password change deadline: ${formattedDeadline} (Asia/Manila)`,
      "",
      "Important: If your password is not changed before this deadline, login will be blocked. You will need to contact your administrator to request a new temporary password.",
      "",
      "After signing in, change your password immediately.",
      "",
      "If you did not request this email, you can safely ignore this message.",
    ].join("\n");
    const html = `
      <!doctype html>
      <html lang="en">
        <head>
          <meta charset="UTF-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
          <title>Your account is ready</title>
        </head>
        <body style="margin:0;padding:0;background-color:#f3f6fb;">
          <div style="display:none;max-height:0;overflow:hidden;opacity:0;">
            Your DOST VI DSS account is ready. Login and update your password before the deadline.
          </div>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f3f6fb;padding:24px 12px;">
            <tr>
              <td align="center">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:620px;background:#ffffff;border:1px solid #e5e7eb;border-radius:14px;overflow:hidden;">
                  <tr>
                    <td style="background:#1d4ed8;padding:22px 28px;color:#ffffff;font-family:Arial,sans-serif;">
                      <p style="margin:0;font-size:12px;letter-spacing:0.8px;text-transform:uppercase;opacity:0.9;">DOST VI DSS</p>
                      <h1 style="margin:8px 0 0;font-size:24px;line-height:1.2;">Your Account Is Ready</h1>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:28px 28px 14px;font-family:Arial,sans-serif;color:#111827;">
                      <p style="margin:0 0 14px;font-size:18px;line-height:1.6;font-weight:700;">Welcome to the DOST VI Decision Support System.</p>
                      <p style="margin:0 0 22px;font-size:15px;line-height:1.7;">An admin created your account. Click the button below and use the temporary password below to login and set a new password before the deadline.</p>
                      <p style="margin:0 0 22px;font-size:15px;line-height:1.7;letter-spacing:0.2px;text-transform:uppercase;">Deadline: <span style="font-weight:700;">${formattedDeadline} (Asia/Manila)</span></p>
                      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 18px;">
                        <tr>
                          <td style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:8px;padding:12px 14px;font-family:Arial,sans-serif;color:#1e3a8a;">
                            <p style="margin:0 0 6px;font-size:12px;font-weight:700;letter-spacing:0.2px;text-transform:uppercase;">Temporary Password</p>
                            <p style="margin:0;font-size:16px;font-weight:700;line-height:1.4;word-break:break-all;">${password}</p>
                          </td>
                        </tr>
                      </table>
                      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 18px;">
                        <tr>
                          <td style="background:#fff1f2;border:1px solid #fecdd3;border-left:4px solid #e11d48;border-radius:8px;padding:12px 14px;font-family:Arial,sans-serif;color:#881337;">
                            <p style="margin:0;font-size:13px;line-height:1.6;">If you do not change your password before the deadline, login access will be blocked. Contact your administrator to request a new temporary password.</p>
                          </td>
                        </tr>
                      </table>
                      <table role="presentation" cellspacing="0" cellpadding="0" align="center" style="margin:0 auto 6px;">
                        <tr>
                          <td>
                            <a href="${url}" style="display:inline-block;background:#2563eb;color:#ffffff;text-decoration:none;font-size:14px;font-weight:700;padding:12px 22px;border-radius:8px;">Go to Login</a>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:0 28px 28px;font-family:Arial,sans-serif;color:#6b7280;">
                      <p style="margin:0 0 8px;font-size:12px;line-height:1.6;font-weight:700">For security, change your temporary password right after your first sign-in.</p>
                      <p style="margin:0;font-size:12px;line-height:1.6;">If you did not request this email, you can safely ignore this message.</p>
                    </td>
                  </tr>
                  <tr>
                    <td style="background:#f8fafc;border-top:1px solid #e5e7eb;padding:16px 28px;font-family:Arial,sans-serif;color:#475569;">
                      <p style="margin:0 0 4px;font-size:12px;font-weight:700;letter-spacing:0.4px;text-transform:uppercase;color:#1e3a8a;">DOST VI DSS</p>
                      <p style="margin:0 0 4px;font-size:12px;line-height:1.6;">Department of Science and Technology Region VI Decision Support System</p>
                      <p style="margin:0;font-size:11px;line-height:1.6;color:#64748b;">Automated security notification. Please do not reply directly to this email.</p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </body>
      </html>
    `;

    try {
      const transporter = await this.transporterPromise;
      const info = await transporter.sendMail({
        from: `"DOST VI DSS" <${senderEmail}>`,
        to: email.trim(),
        subject,
        text,
        html,
        replyTo: senderEmail,
      });

      return {
        messageId: info.messageId,
      };
    } catch (error) {
      console.error("Email error:", error);
      throw error;
    }
  }
}
