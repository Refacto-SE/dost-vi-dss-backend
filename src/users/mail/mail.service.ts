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
    isResend: boolean,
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
      "This temporary password expires in 3 days.",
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

      <body style="margin:0;padding:0;background:#f1f5f9;font-family:Arial,sans-serif;">
        <div style="padding:32px 16px;">
          <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:14px;border:1px solid #e5e7eb;overflow:hidden;">

            <!-- Header -->
            <div style="background:#2563eb;padding:28px 32px 24px;">
              <span style="font-size:13px;font-weight:600;color:#e0e7ff;">DOST VI · DSS</span>

              <h1 style="margin:10px 0 6px;font-size:22px;font-weight:600;color:#ffffff;">
                Your account is ready
              </h1>

              <p style="margin:0;font-size:13px;color:#c7d2fe;">
                Department of Science and Technology Region VI Decision Support System
              </p>
            </div>

            <!-- Body -->
            <div style="padding:28px 32px;">

              <p style="margin:0 0 12px;font-size:15px;font-weight:600;color:#111827;">
                Welcome to DOST VI DSS.
              </p>

              <p style="margin:0 0 20px;font-size:14px;color:#4b5563;line-height:1.7;">
                ${
                  isResend
                    ? "An administrator resent your password. Use the temporary password below to sign in, then update your password before the deadline."
                    : "An administrator created your account. Use the temporary password below to sign in, then update your password before the deadline."
                }
              </p>

              <p style="margin:0 0 16px;font-size:13px;color:#9a3412;font-weight:600;line-height:1.6;">
                This temporary password expires in 3 days.
              </p>

              <!-- Deadline -->
              <div style="margin-bottom:18px;padding:12px 14px;background:#fff7ed;border-radius:10px;">
                <span style="font-size:12px;font-weight:600;color:#9a3412;display:inline-block;vertical-align:middle;">
                  Deadline:
                </span>
                <span style="display:block;font-size:13px;color:#c2410c;margin-top:4px;">
                  ${formattedDeadline} (Asia/Manila)
                </span>
              </div>

              <!-- Password -->
              <div style="margin-bottom:22px;">
                <p style="margin:0 0 8px;font-size:11px;font-weight:600;color:#6b7280;letter-spacing:0.6px;">
                  TEMPORARY PASSWORD
                </p>

                <div style="padding:16px;background:#f3f4f6;border-radius:10px;text-align:center;">
                  <code style="font-family:monospace;font-size:16px;font-weight:700;color:#111827;letter-spacing:1px;word-break:break-all;">
                    ${password}
                  </code>
                </div>
              </div>

              <!-- Security Warning -->
              <div style="margin-bottom:20px;padding:14px 16px;background:#fef2f2;border-left:4px solid #dc2626;border-radius:10px;">
                <div style="display:flex;align-items:flex-start;gap:8px;">
                  <p style="margin:0;font-size:14px;font-weight:700;color:#b91c1c;line-height:1.5;">
                    You must change your password immediately after your first sign-in.
                  </p>
                </div>
              </div>

              <!-- CTA -->
              <a href="${url}" 
                style="display:block;text-align:center;padding:14px;background:#2563eb;color:#ffffff;text-decoration:none;font-size:14px;font-weight:600;border-radius:10px;">
                Go to Login →
              </a>

            </div>

            <!-- Divider -->
            <div style="height:1px;background:#e5e7eb;"></div>

            <!-- Footer -->
            <div style="padding:18px 32px;background:#f9fafb;">

              <p style="margin:0 0 10px;font-size:13px;color:#111827;font-weight:600;">
                Missing the deadline will block access. Contact your administrator to request a new temporary password.
              </p>

              <p style="margin:0;font-size:12px;color:#6b7280;">
                If you did not expect this email, you can safely ignore it.
              </p>

              <p style="margin-top:14px;font-size:11px;color:#9ca3af;">
                DOST VI DSS · Automated notification · Do not reply
              </p>
            </div>

          </div>
        </div>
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
