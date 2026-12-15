import { apiErrorSchema, endpoints, healthResponseSchema, API_VERSION } from '../_shared/api.ts';
import { config } from '../_shared/config.ts';

/**
 * /v1 Edge Function skeleton (ARCHITECTURE-RULES 6). Pure: takes a Request and a clock, returns a Response, so the
 * contract tests run it without Deno. Responses are checked against the shared schema before they leave.
 * One function ("api") with many /v1 routes; a breaking change adds /v2 routes and keeps these working.
 */
function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

function error(status: number, code: string, message: string): Response {
  return json(status, apiErrorSchema.parse({ error: { code, message } }));
}

export async function handle(request: Request, now: () => Date = () => new Date()): Promise<Response> {
  // Supabase serves the function at /api/..., so drop that prefix before routing.
  const path = new URL(request.url).pathname.replace(/^\/api(?=\/)/, '');

  if (path === endpoints.health.path) {
    if (request.method !== endpoints.health.method) return error(405, 'method_not_allowed', 'Use GET.');
    const body = healthResponseSchema.parse({
      ok: true,
      api: API_VERSION,
      journeyType: config.defaultJourneyType,
      serverTime: now().toISOString(),
    });
    return json(200, body);
  }

  return error(404, 'not_found', 'Unknown route.');
}
