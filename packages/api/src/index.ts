import { z } from 'zod';
import { JOURNEY_TYPES } from '@grumani/config';

/**
 * The one schema file for the API (ARCHITECTURE-RULES 6). Edge Functions live under /v1.
 * Requests and responses are checked at the edge with these schemas, and by the typed client.
 * A breaking change creates /v2 and keeps /v1 working until the minimum app version passes it.
 */
export const API_VERSION = 'v1' as const;

export const healthResponseSchema = z.object({
  ok: z.literal(true),
  api: z.literal(API_VERSION),
  journeyType: z.enum(JOURNEY_TYPES),
  serverTime: z.string(),
});
export type HealthResponse = z.infer<typeof healthResponseSchema>;

export const apiErrorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
  }),
});
export type ApiError = z.infer<typeof apiErrorSchema>;

/** Every endpoint in one table: the contract tests check each function against its entry. */
export const endpoints = {
  health: { method: 'GET', path: `/${API_VERSION}/health`, response: healthResponseSchema },
} as const;

export type FetchLike = (url: string, init?: { method?: string; headers?: Record<string, string> }) => Promise<{
  ok: boolean;
  status: number;
  json(): Promise<unknown>;
}>;

export class ApiRequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'ApiRequestError';
  }
}

/** Typed client shared by web and mobile. Phones only ask; they never decide outcomes. */
export function createApiClient(options: { baseUrl: string; fetch: FetchLike; headers?: Record<string, string> }) {
  const base = options.baseUrl.replace(/\/$/, '');
  return {
    async health(): Promise<HealthResponse> {
      const res = await options.fetch(`${base}${endpoints.health.path}`, {
        method: endpoints.health.method,
        headers: options.headers,
      });
      const body = await res.json();
      if (!res.ok) {
        const parsed = apiErrorSchema.safeParse(body);
        throw new ApiRequestError(parsed.success ? parsed.data.error.message : 'Request failed', res.status);
      }
      return endpoints.health.response.parse(body);
    },
  };
}
