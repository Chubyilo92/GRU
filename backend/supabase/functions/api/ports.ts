/**
 * What the /v1 function needs from the outside world, as small interfaces (ARCHITECTURE-RULES 3). The Deno entry
 * (index.ts) fills them with the real services; the tests fill them with an in-memory Postgres (PGlite) and fakes,
 * so every route is tested against the real migrations with no network.
 */

/** Run SQL with $1, $2 ... parameters and get the rows back. */
export interface Sql {
  query<T = Record<string, unknown>>(text: string, params?: unknown[]): Promise<T[]>;
}

export interface Db extends Sql {
  /** Everything inside `fn` commits together or not at all. */
  transaction<T>(fn: (tx: Sql) => Promise<T>): Promise<T>;
}

export interface VerifiedUser {
  userId: string;
  isAnonymous: boolean;
  /** Linked sign-in providers, for example ['apple'] once backed up with Apple. */
  providers: string[];
}

/** Checks a Supabase access token (the phone's or the web page's invisible account). */
export interface AuthVerifier {
  verify(accessToken: string): Promise<VerifiedUser | null>;
}

/** Removes a sign-in for good (Supabase Auth admin). Deleting it removes the person's rows too. */
export interface AuthAdmin {
  deleteUser(userId: string): Promise<void>;
  /** Dev tools (M4a): a sign-in nobody uses, for a pretend member of the seeded test group. Returns its id. */
  createTestUser(): Promise<string>;
}

/** Tells the owner that something scheduled failed (docs/ERROR-MESSAGES.md: "Day close at 4am fails"). */
export interface Alerts {
  send(subject: string, body: string): Promise<void>;
}

/** Sign in with Apple REST API (Apple 5.1.1(v): revoke the token when the account is deleted). */
export interface AppleTokens {
  /** Swap the one-time authorization code from the phone for a refresh token. Null when Apple refuses. */
  exchangeCode(authorizationCode: string): Promise<{ refreshToken: string; clientId: string } | null>;
  revoke(refreshToken: string, clientId: string): Promise<void>;
  /** Apple's server-to-server notification: who, and what happened. Null when the message is not genuinely Apple's. */
  readNotification(payload: string): Promise<{ type: string; appleUserId: string } | null>;
  /** The client id used when the Apple sign-in came through the web flow (Android). */
  webClientId: string | null;
}

/** The web page's bot check (verified on the server, never trusted from the browser). */
export interface BotCheck {
  verify(token: string, address: string | null): Promise<boolean>;
}

/** What the stores say about one person, through RevenueCat (M5). */
export interface Subscriber {
  subscriptions: { product: string; activeUntil: string | null; willRenew: boolean; store: string; sandbox: boolean }[];
  purchases: { product: string; transactionId: string; purchasedAt: string; store: string; sandbox: boolean }[];
}
export interface StorePort {
  /** The secret RevenueCat's webhook must send; null until it is set (then every webhook is refused). */
  webhookSecret: string | null;
  /** Null when RevenueCat cannot be asked (no key yet, or it is down): nothing is changed then. */
  subscriber(userId: string): Promise<Subscriber | null>;
}

/** Private storage for voice notes (M6a): only the server hands out addresses, and only to the group's members. */
export interface VoiceStore {
  /** A one-time address the phone uploads the recording to. Null when storage cannot be reached. */
  uploadUrl(path: string): Promise<string | null>;
  /** A short-lived address to play it from. Null when it is gone or storage cannot be reached. */
  playUrl(path: string): Promise<string | null>;
  remove(paths: string[]): Promise<void>;
}

/** Expo's push service (M6a). Failing never stops anything else: a push that cannot be sent is simply not sent. */
export interface PushMessage {
  to: string;
  title: string;
  body: string;
  data: Record<string, string>;
}
export interface PushSender {
  send(messages: PushMessage[]): Promise<void>;
}

/** Klipy's GIF search (M6a). The key lives only on the server. Throws when Klipy cannot be asked: the route fails open. */
export interface GifSearch {
  search(query: string, options: { contentFilter: string; perPage: number; customerId: string }): Promise<{ id: string; preview: string; width: number | null; height: number | null }[]>;
}

/**
 * The AI that judges a reported message or name (M7; GRUMANI 12). It is shown only what was reported. Throws when it
 * cannot be asked: the report then waits for the next hour.
 */
export type Verdict = 'ok' | 'violation' | 'serious';
export interface ReviewItem {
  kind: 'text' | 'gif' | 'voice' | 'name';
  text: string | null;
  /** A GIF's small picture, or a short-lived address of a voice note's sound. */
  pictureUrl: string | null;
  soundUrl: string | null;
}
export interface Reviewer {
  judge(item: ReviewItem): Promise<Verdict>;
}

/** Sends Contact us messages to the support inbox (SES). Throws when it cannot be sent. */
export interface Mailer {
  send(mail: { subject: string; body: string; replyTo: string | null }): Promise<void>;
}

export interface ServerDeps {
  db: Db;
  auth: AuthVerifier;
  authAdmin: AuthAdmin;
  apple: AppleTokens;
  botCheck: BotCheck;
  alerts: Alerts;
  store: StorePort;
  voices: VoiceStore;
  push: PushSender;
  gifs: GifSearch;
  /** Null (owner, 30 Dec): no AI. Reports are emailed to the owner, who decides on the review page. */
  reviewer: Reviewer | null;
  mailer: Mailer;
  /** A whole number from 0 to n-1, from a cryptographic source in production. */
  randomInt(n: number): number;
}
