import { handle } from './handler.ts';

// Deno entry point (Supabase Edge Functions). All logic lives in handler.ts.
declare const Deno: { serve(handler: (request: Request) => Response | Promise<Response>): unknown };
Deno.serve((request) => handle(request));
