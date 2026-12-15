import type { EmailAdapter, EmailMessage } from './email';

export function createFakeEmail(): EmailAdapter & { sent: EmailMessage[] } {
  const sent: EmailMessage[] = [];
  return {
    sent,
    async send(message) {
      sent.push(message);
    },
  };
}
