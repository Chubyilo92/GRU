/**
 * Email adapter (AWS SES from info@grumani.app). Version and last checked: TECH-COMPLIANCE 1, 14 Dec 2026.
 * Server side only. Sends "Contact us" mail, serious-case alerts and job-failure alerts.
 */
export interface EmailMessage {
  to: string;
  subject: string;
  body: string;
}

export interface EmailAdapter {
  send(message: EmailMessage): Promise<void>;
}
