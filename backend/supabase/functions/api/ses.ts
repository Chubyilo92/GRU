/**
 * Amazon SES (Deno only): plain-text mail from and to the support inbox, signed by hand (AWS Signature Version 4,
 * SES API v2 "SendEmail"; last checked 30 Dec 2026). Returns null until the keys are set, so nothing pretends to send.
 */
const enc = new TextEncoder();
const hex = (buf: ArrayBuffer) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const sha256 = async (text: string) => hex(await crypto.subtle.digest('SHA-256', enc.encode(text)));
async function hmac(key: BufferSource, text: string): Promise<ArrayBuffer> {
  const k = await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return crypto.subtle.sign('HMAC', k, enc.encode(text));
}

export interface Ses {
  send(mail: { subject: string; body: string; replyTo: string | null }): Promise<void>;
}

export function createSes(cfg: { accessKeyId: string; secretAccessKey: string; region: string; from: string; to: string }): Ses | null {
  if (!cfg.accessKeyId || !cfg.secretAccessKey) return null;
  const host = `email.${cfg.region}.amazonaws.com`;
  const path = '/v2/email/outbound-emails';
  return {
    async send(mail) {
      const payload = JSON.stringify({
        FromEmailAddress: cfg.from,
        Destination: { ToAddresses: [cfg.to] },
        ...(mail.replyTo ? { ReplyToAddresses: [mail.replyTo] } : {}),
        Content: { Simple: { Subject: { Data: mail.subject.slice(0, 200), Charset: 'UTF-8' }, Body: { Text: { Data: mail.body, Charset: 'UTF-8' } } } },
      });
      // eslint-disable-next-line no-restricted-syntax -- Amazon checks the signature against the real time, never a mocked one
      const amzDate = new Date().toISOString().replace(/[-:]|\.\d{3}/g, '');
      const date = amzDate.slice(0, 8);
      const payloadHash = await sha256(payload);
      const canonical = `POST\n${path}\n\ncontent-type:application/json\nhost:${host}\nx-amz-date:${amzDate}\n\ncontent-type;host;x-amz-date\n${payloadHash}`;
      const scope = `${date}/${cfg.region}/ses/aws4_request`;
      const toSign = `AWS4-HMAC-SHA256\n${amzDate}\n${scope}\n${await sha256(canonical)}`;
      let key: ArrayBuffer = await hmac(enc.encode(`AWS4${cfg.secretAccessKey}`) as BufferSource, date);
      for (const part of [cfg.region, 'ses', 'aws4_request']) key = await hmac(key, part);
      const signature = hex(await hmac(key, toSign));
      const res = await fetch(`https://${host}${path}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-amz-date': amzDate, authorization: `AWS4-HMAC-SHA256 Credential=${cfg.accessKeyId}/${scope}, SignedHeaders=content-type;host;x-amz-date, Signature=${signature}` },
        body: payload,
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) throw new Error(`SES answered ${res.status}`);
    },
  };
}
