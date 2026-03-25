import { Resend } from "resend";

export type SendEmailInput = {
  to: string;
  subject: string;
  textBody: string;
  htmlBody?: string | null;
};

export type SendEmailResult = {
  providerMessageId: string | null;
};

export interface EmailService {
  isConfigured(): boolean;
  send(input: SendEmailInput): Promise<SendEmailResult>;
}

class ResendEmailService implements EmailService {
  private client: Resend;

  constructor(private readonly apiKey: string, private readonly from: string) {
    this.client = new Resend(apiKey);
  }

  isConfigured() {
    return true;
  }

  async send(input: SendEmailInput): Promise<SendEmailResult> {
    const response = await this.client.emails.send({
      from: this.from,
      to: [input.to],
      subject: input.subject,
      text: input.textBody,
      html: input.htmlBody || undefined,
    });

    if (response.error) {
      throw new Error(response.error.message);
    }

    return {
      providerMessageId: response.data?.id ?? null,
    };
  }
}

class NoopEmailService implements EmailService {
  isConfigured() {
    return false;
  }

  async send(_input: SendEmailInput): Promise<SendEmailResult> {
    void _input;
    return {
      providerMessageId: null,
    };
  }
}

function createEmailService(): EmailService {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim();

  if (!apiKey || !from) {
    return new NoopEmailService();
  }

  return new ResendEmailService(apiKey, from);
}

export const emailService = createEmailService();
