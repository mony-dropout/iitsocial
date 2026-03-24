type ProfileInteractionEmailPayload = {
  studentEntryNumber: string;
  interactionType: string;
};

export interface EmailService {
  sendProfileInteractionEmail(payload: ProfileInteractionEmailPayload): Promise<void>;
}

class NoopEmailService implements EmailService {
  async sendProfileInteractionEmail(_payload: ProfileInteractionEmailPayload) {
    void _payload;
    return;
  }
}

export const emailService: EmailService = new NoopEmailService();
