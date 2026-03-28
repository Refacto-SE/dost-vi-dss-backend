export class SendMailInput {
  from!: string;
  to!: string;
  subject!: string;
  text!: string;
  html!: string;
  replyTo!: string;
}

export class SendMailInfo {
  messageId!: string;
}

export class MailTransportAuth {
  user?: string;
  pass?: string;
}

export class MailTransportOptions {
  service!: string;
  auth!: MailTransportAuth;
}

export abstract class TransporterLike {
  abstract sendMail(mail: SendMailInput): Promise<SendMailInfo>;
}

export abstract class NodemailerLike {
  abstract createTransport(options: MailTransportOptions): TransporterLike;
}

export class NodemailerModuleShape {
  default?: unknown;
}
