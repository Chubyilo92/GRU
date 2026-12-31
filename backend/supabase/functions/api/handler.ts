import type { z } from 'zod';
import { apiErrorSchema, endpoints, healthResponseSchema, API_VERSION } from '../_shared/api.ts';
import { config } from '../_shared/config.ts';
import type { ServerDeps, VerifiedUser } from './ports.ts';
import {
  ApiFailure,
  appleNotification,
  changeTimezone,
  createGroup,
  createMergeTicket,
  deleteAccount,
  deleteGroup,
  ensureUser,
  getGroup,
  getMe,
  leave,
  mergeInto,
  noticeSeen,
  recordBackup,
  redeemCode,
  removeMember,
  rename,
  resetInvite,
  startWebGuest,
} from './groups.ts';
import { caress, closeDueDays, devOthers, devSeed, devSkip, devTalk, doJob, getCare, jobsStatus, playStart } from './care.ts';
import { getJourney } from './journey.ts';
import { ask, ballot, buy, chipIn, closeDueSpends, devShop, getShop, getWallet, openLeaderboard, place, startPremium, takeWithPlus, wear } from './shop.ts';
import { storeWebhook, syncStore } from './store.ts';
import { reviewDemo } from './review-demo.ts';
import { contactUs, newNickname, reportName, reviewDecide, reviewLook, reviewReports, wipeAttempts, wipeContact } from './moderation.ts';
import { getBlocks, searchGifs, getChat, getOlder, getChats, muteChat, readChat, reportMessage, sendMessage, setBlock, startVoice, wipeChat } from './chat.ts';
import { forgetPushToken, nudge, pushSamNews, runPushes, savePushToken } from './pushes.ts';
import { castVote, getVote, quizAnswer, quizBonus, quizStart } from './games.ts';
import { buildDone, finishEarly, getBuild, invitePreview, pick, promise, revealSeen, setBase, setGroupType, settleMine, suggestName, voteName } from './build.ts';

/**
 * /v1 Edge Function (ARCHITECTURE-RULES 6). Pure: takes a Request, a clock and the outside services (ports.ts), and
 * returns a Response, so the contract tests run it without Deno against an in-memory Postgres. Requests and responses
 * are checked against the shared schema in packages/api before anything happens or leaves.
 * One function ("api") with many /v1 routes; a breaking change adds /v2 routes and keeps these working.
 */
function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

function error(status: number, code: string, message: string): Response {
  return json(status, apiErrorSchema.parse({ error: { code, message } }));
}

type EndpointName = keyof typeof endpoints;

interface Route {
  name: EndpointName;
  match: RegExpMatchArray;
}

function route(method: string, path: string): Route | 'wrong_method' | null {
  let wrongMethod = false;
  for (const [name, e] of Object.entries(endpoints) as [EndpointName, (typeof endpoints)[EndpointName]][]) {
    const pattern = new RegExp(`^${e.path.replace(':id', '([^/]+)')}$`);
    const match = path.match(pattern);
    if (!match) continue;
    if (e.method !== method) {
      wrongMethod = true;
      continue;
    }
    return { name, match };
  }
  return wrongMethod ? 'wrong_method' : null;
}

async function readBody<S extends z.ZodType>(request: Request, schema: S): Promise<z.infer<S>> {
  let raw: unknown;
  try {
    const text = await request.text();
    raw = text ? JSON.parse(text) : {};
  } catch {
    throw new ApiFailure(400, 'bad_request', 'The request could not be read.');
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) throw new ApiFailure(400, 'bad_request', 'The request could not be read.');
  return parsed.data;
}

function clientAddress(request: Request): string | null {
  const forwarded = request.headers.get('x-forwarded-for');
  return forwarded ? (forwarded.split(',')[0]?.trim() ?? null) : null;
}

async function signedIn(request: Request, deps: ServerDeps): Promise<VerifiedUser> {
  const header = request.headers.get('authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  const user = token ? await deps.auth.verify(token) : null;
  if (!user) throw new ApiFailure(401, 'signed_out', 'Please open the app again.');
  return user;
}

function respond<N extends EndpointName>(name: N, body: unknown): Response {
  return json(200, endpoints[name].response.parse(body));
}

const appleNotificationPath = `/${API_VERSION}/apple/notifications`;

const storeWebhookPath = `/${API_VERSION}/store/revenuecat`;

/** The web page (grumani.app) calls this function from the browser: only that site may (M3). */
export const WEB_ORIGINS = ['https://grumani.app', 'https://www.grumani.app'];

function withCors(request: Request, response: Response): Response {
  const origin = request.headers.get('origin');
  if (!origin || !WEB_ORIGINS.includes(origin)) return response;
  const headers = new Headers(response.headers);
  headers.set('access-control-allow-origin', origin);
  headers.set('vary', 'origin');
  return new Response(response.body, { status: response.status, headers });
}

export async function handle(request: Request, now: () => Date = () => new Date(), deps?: ServerDeps): Promise<Response> {
  if (request.method === 'OPTIONS') {
    const origin = request.headers.get('origin');
    if (!origin || !WEB_ORIGINS.includes(origin)) return new Response(null, { status: 403 });
    return new Response(null, {
      status: 204,
      headers: {
        'access-control-allow-origin': origin,
        'access-control-allow-methods': 'GET, POST, OPTIONS',
        'access-control-allow-headers': 'authorization, apikey, content-type, x-client-info',
        'access-control-max-age': '86400',
        vary: 'origin',
      },
    });
  }
  return withCors(request, await route_(request, now, deps));
}

async function route_(request: Request, now: () => Date, deps?: ServerDeps): Promise<Response> {
  // Supabase serves the function at /api/..., so drop that prefix before routing.
  const path = new URL(request.url).pathname.replace(/^\/api(?=\/)/, '');

  try {
    // Apple's server-to-server notifications arrive as a form post, outside the app's schema.
    if (path === appleNotificationPath) {
      if (request.method !== 'POST') return error(405, 'method_not_allowed', 'Use POST.');
      if (!deps) return error(503, 'unavailable', "That's on us. Try again.");
      const text = await request.text();
      const payload = new URLSearchParams(text).get('payload') ?? (text.startsWith('{') ? (JSON.parse(text) as { payload?: string }).payload : null);
      if (!payload) return error(400, 'bad_request', 'No payload.');
      await appleNotification(deps, payload, now());
      return json(200, { ok: true });
    }

    // RevenueCat's webhook (M5) carries its own secret, not a person's sign-in.
    if (path === storeWebhookPath) {
      if (request.method !== 'POST') return error(405, 'method_not_allowed', 'Use POST.');
      if (!deps) return error(503, 'unavailable', "That's on us. Try again.");
      return json(200, await storeWebhook(deps, request.headers.get('authorization'), await request.text(), now()));
    }

    const found = route(request.method, path);
    if (found === 'wrong_method') return error(405, 'method_not_allowed', 'Wrong method for this route.');
    if (!found) return error(404, 'not_found', 'Unknown route.');

    if (found.name === 'health') {
      // M7: the oldest app version still served. If it cannot be read the app is simply not held back.
      const min = deps ? await deps.db.query<{ value: unknown }>(`select value from public.app_config where key = 'min_app_version'`).then((r) => r[0]?.value, () => undefined) : undefined;
      return respond('health', healthResponseSchema.parse({ ok: true, api: API_VERSION, journeyType: config.defaultJourneyType, serverTime: now().toISOString(), ...(typeof min === 'string' && /^\d+(\.\d+){0,2}$/.test(min) ? { minAppVersion: min } : {}) }));
    }

    if (!deps) return error(503, 'unavailable', "That's on us. Try again.");

    // The invite page is public: the code is the key, and it says only what the page shows (01 Flow 3, screen 1).
    if (found.name === 'invite') {
      return respond('invite', await invitePreview(deps, decodeURIComponent(found.match[1] ?? ''), now()));
    }

    // The owner's review page (M7): the long random key from his email is the only key.
    if (found.name === 'reviewLook' || found.name === 'reviewDecide') {
      if (found.name === 'reviewLook') return respond('reviewLook', await reviewLook(deps, (await readBody(request, endpoints.reviewLook.request)).token));
      const body = await readBody(request, endpoints.reviewDecide.request);
      return respond('reviewDecide', await reviewDecide(deps, body.token, body.verdict, now()));
    }

    // The scheduler's knock carries the server's own secret; the status answer says nothing private (M4a).
    if (found.name === 'closeDays') {
      const closed = await closeDueDays(deps, request.headers.get('x-cron-secret'), now());
      await closeDueSpends(deps, now());
      // The chat's 24 hour wipe rides on the same knock; a failure here is logged and never stops the day close.
      await wipeChat(deps, now()).catch((e) => console.error('chat wipe failed', e instanceof Error ? e.message : e));
      // The hourly review of reports rides on it too (it does nothing until an hour has passed), and the 30 day
      // tidy of Contact us messages. It alerts the owner itself when a report could not be judged.
      await reviewReports(deps, now()).catch((e) => console.error('report review failed', e instanceof Error ? e.message : e));
      await wipeContact(deps, now()).catch((e) => console.error('contact tidy failed', e instanceof Error ? e.message : e));
      await wipeAttempts(deps, now()).catch((e) => console.error('attempts tidy failed', e instanceof Error ? e.message : e));
      // So do the morning, 6pm, 9pm and away pushes (each person's own clock decides).
      await runPushes(deps, now()).catch((e) => console.error('pushes failed', e instanceof Error ? e.message : e));
      return respond('closeDays', closed);
    }
    if (found.name === 'jobsStatus') return respond('jobsStatus', await jobsStatus(deps, now()));

    const user = await signedIn(request, deps);
    const at = now();
    const id = found.match[1] ? decodeURIComponent(found.match[1]) : '';

    if (found.name === 'webGuest') {
      const body = await readBody(request, endpoints.webGuest.request);
      return respond('webGuest', await startWebGuest(deps, user.userId, clientAddress(request), body.botToken, at));
    }

    await ensureUser(deps.db, user.userId, 'app', at, request.headers.get('x-timezone'));

    switch (found.name) {
      case 'me':
        await settleMine(deps, user.userId, at);
        return respond('me', await getMe(deps.db, user.userId, at));
      case 'createGroup':
        return respond('createGroup', await createGroup(deps, user.userId, await readBody(request, endpoints.createGroup.request), at));
      case 'group':
        await settleMine(deps, user.userId, at);
        return respond('group', await getGroup(deps.db, user.userId, id, at));
      case 'build':
        return respond('build', await getBuild(deps, user.userId, id, at));
      case 'setBase':
        return respond('setBase', await setBase(deps, user.userId, id, (await readBody(request, endpoints.setBase.request)).base, at));
      case 'pick': {
        const body = await readBody(request, endpoints.pick.request);
        return respond('pick', await pick(deps, user.userId, id, body.card, body.option, at));
      }
      case 'buildDone':
        return respond('buildDone', await buildDone(deps, user.userId, id, at));
      case 'suggestName':
        return respond('suggestName', await suggestName(deps, user.userId, id, (await readBody(request, endpoints.suggestName.request)).name, at));
      case 'voteName':
        return respond('voteName', await voteName(deps, user.userId, id, (await readBody(request, endpoints.voteName.request)).suggestionId, at));
      case 'groupType': {
        const body = await readBody(request, endpoints.groupType.request);
        return respond('groupType', await setGroupType(deps, user.userId, id, body.type, body.other, at));
      }
      case 'finishEarly':
        return respond('finishEarly', await finishEarly(deps, user.userId, id, at));
      case 'revealSeen':
        return respond('revealSeen', await revealSeen(deps, user.userId, id, at));
      case 'promise':
        return respond('promise', await promise(deps, user.userId, id, at));
      case 'redeem': {
        const body = await readBody(request, endpoints.redeem.request);
        // The store reviewers' code (M7) makes them their own ready-made group; any other code is an ordinary one.
        const demo = await reviewDemo(deps, user.userId, body, request.headers.get('x-timezone'), at);
        return respond('redeem', demo ?? (await redeemCode(deps, user.userId, clientAddress(request), body, at)));
      }
      case 'leave':
        return respond('leave', await leave(deps.db, user.userId, id, at));
      case 'removeMember': {
        const body = await readBody(request, endpoints.removeMember.request);
        return respond('removeMember', await removeMember(deps.db, user.userId, id, body.userId, at));
      }
      case 'resetInvite':
        return respond('resetInvite', await resetInvite(deps, user.userId, id, at));
      case 'rename':
        return respond('rename', await rename(deps.db, user.userId, id, (await readBody(request, endpoints.rename.request)).name));
      case 'timezone':
        return respond('timezone', await changeTimezone(deps.db, user.userId, id, (await readBody(request, endpoints.timezone.request)).timezone));
      case 'deleteGroup':
        return respond('deleteGroup', await deleteGroup(deps.db, user.userId, id, (await readBody(request, endpoints.deleteGroup.request)).confirmName, at));
      case 'noticeSeen':
        return respond('noticeSeen', await noticeSeen(deps.db, user.userId, id, at));
      case 'backup':
        return respond('backup', await recordBackup(deps, user, await readBody(request, endpoints.backup.request), at));
      case 'mergeTicket':
        return respond('mergeTicket', await createMergeTicket(deps, user.userId, at));
      case 'merge':
        return respond('merge', await mergeInto(deps, user.userId, (await readBody(request, endpoints.merge.request)).ticket, at));
      case 'deleteAccount':
        return respond('deleteAccount', await deleteAccount(deps, user.userId, at));
      case 'care':
        return respond('care', await getCare(deps, user.userId, id, at));
      case 'doJob': {
        const body = await readBody(request, endpoints.doJob.request);
        const done = await doJob(deps, user.userId, id, body.kind, body.doneAt, at, { score: body.score, quizId: body.quizId, run: body.run });
        // If that broke someone's record, Sam has just told the chat: the person who lost it gets the one push.
        await pushSamNews(deps, id, at);
        return respond('doJob', done);
      }
      case 'quizStart':
        return respond('quizStart', await quizStart(deps, user.userId, id, (await readBody(request, endpoints.quizStart.request)).kind, at));
      case 'quizBonus': {
        const body = await readBody(request, endpoints.quizBonus.request);
        return respond('quizBonus', await quizBonus(deps, user.userId, id, body.quizId, at));
      }
      case 'playStart':
        return respond('playStart', await playStart(deps, user.userId, id, (await readBody(request, endpoints.playStart.request)).kind, at));
      case 'quizAnswer': {
        const body = await readBody(request, endpoints.quizAnswer.request);
        return respond('quizAnswer', await quizAnswer(deps, user.userId, id, body.quizId, body.index, body.choice, at));
      }
      case 'vote':
        return respond('vote', await getVote(deps, user.userId, id, at));
      case 'castVote': {
        const body = await readBody(request, endpoints.castVote.request);
        return respond('castVote', await castVote(deps, user.userId, id, body.voteId, body.choice, at));
      }
      case 'caress':
        return respond('caress', await caress(deps, user.userId, id, (await readBody(request, endpoints.caress.request)).doneAt, at));
      case 'shop':
        return respond('shop', await getShop(deps, user.userId, id, at));
      case 'shopBuy':
        return respond('shopBuy', await buy(deps, user.userId, id, await readBody(request, endpoints.shopBuy.request), at));
      case 'shopAsk': {
        const { chipIn: points, ...worn } = await readBody(request, endpoints.shopAsk.request);
        return respond('shopAsk', await ask(deps, user.userId, id, worn, points, at));
      }
      case 'shopVote': {
        const body = await readBody(request, endpoints.shopVote.request);
        return respond('shopVote', await ballot(deps, user.userId, id, body.voteId, body.yes, at));
      }
      case 'shopChipIn': {
        const body = await readBody(request, endpoints.shopChipIn.request);
        return respond('shopChipIn', await chipIn(deps, user.userId, id, body.voteId, body.points, at));
      }
      case 'shopWear':
        return respond('shopWear', await wear(deps, user.userId, id, (await readBody(request, endpoints.shopWear.request)).outfit, at));
      case 'shopPlace': {
        const body = await readBody(request, endpoints.shopPlace.request);
        return respond('shopPlace', await place(deps, user.userId, id, body.spot, body.piece, at));
      }
      case 'shopPremium':
        return respond('shopPremium', await startPremium(deps, user.userId, id, await readBody(request, endpoints.shopPremium.request), at));
      case 'shopTake':
        return respond('shopTake', await takeWithPlus(deps, user.userId, id, await readBody(request, endpoints.shopTake.request), at));
      case 'wallet':
        return respond('wallet', await getWallet(deps.db, user.userId, id, at));
      case 'journey':
        return respond('journey', await getJourney(deps, user.userId, id, at));
      case 'leaderboard':
        return respond('leaderboard', await openLeaderboard(deps.db, user.userId, id));
      case 'chats':
        return respond('chats', await getChats(deps, user.userId, at));
      case 'chat':
        return respond('chat', await getChat(deps, user.userId, id, at));
      case 'chatSend':
        return respond('chatSend', await sendMessage(deps, user.userId, id, await readBody(request, endpoints.chatSend.request), at));
      case 'chatOlder':
        return respond('chatOlder', await getOlder(deps, user.userId, id, (await readBody(request, endpoints.chatOlder.request)).before, at));
      case 'chatRead':
        return respond('chatRead', await readChat(deps, user.userId, id, at));
      case 'chatMute':
        return respond('chatMute', await muteChat(deps, user.userId, id, (await readBody(request, endpoints.chatMute.request)).muted, at));
      case 'chatReport':
        return respond('chatReport', await reportMessage(deps, user.userId, id, (await readBody(request, endpoints.chatReport.request)).messageId, at));
      case 'chatVoice':
        return respond('chatVoice', await startVoice(deps, user.userId, id, at));
      case 'reportName': {
        const body = await readBody(request, endpoints.reportName.request);
        return respond('reportName', await reportName(deps, user.userId, id, body.target, body.userId ?? null, at));
      }
      case 'newNickname':
        return respond('newNickname', await newNickname(deps, user.userId, id, (await readBody(request, endpoints.newNickname.request)).nickname));
      case 'contact': {
        const body = await readBody(request, endpoints.contact.request);
        return respond('contact', await contactUs(deps, user.userId, body.message, body.email ?? null, at));
      }
      case 'blocks':
        return respond('blocks', await getBlocks(deps, user.userId));
      case 'block': {
        const body = await readBody(request, endpoints.block.request);
        return respond('block', await setBlock(deps, user.userId, body.userId, body.blocked, at));
      }
      case 'nudge':
        return respond('nudge', await nudge(deps, user.userId, id, (await readBody(request, endpoints.nudge.request)).userId, at));
      case 'gifSearch':
        return respond('gifSearch', await searchGifs(deps, user.userId, (await readBody(request, endpoints.gifSearch.request)).q, at));
      case 'pushToken': {
        const body = await readBody(request, endpoints.pushToken.request);
        return respond('pushToken', await savePushToken(deps, user.userId, body.token, body.platform, at));
      }
      case 'pushTokenForget':
        return respond('pushTokenForget', await forgetPushToken(deps, user.userId, (await readBody(request, endpoints.pushTokenForget.request)).token));
      case 'storeSync':
        return respond('storeSync', await syncStore(deps, user.userId, at));
      case 'devShop':
        await devShop(deps, user.userId, id, at);
        return respond('devShop', await getCare(deps, user.userId, id, at));
      case 'devSeed':
        return respond('devSeed', await (async () => {
          const body = await readBody(request, endpoints.devSeed.request);
          return devSeed(deps, user.userId, body.timezone, at, body.size);
        })());
      case 'devSkip':
        return respond('devSkip', await devSkip(deps, user.userId, id, (await readBody(request, endpoints.devSkip.request)).to, at));
      case 'devOthers':
        return respond('devOthers', await devOthers(deps, user.userId, id, at));
      case 'devTalk':
        return respond('devTalk', await devTalk(deps, user.userId, id, at));
      default:
        return error(404, 'not_found', 'Unknown route.');
    }
  } catch (e) {
    if (e instanceof ApiFailure) return error(e.status, e.code, e.message);
    // "That's on us" (docs/ERROR-MESSAGES.md): our side failed, never the person's.
    console.error('api error', e instanceof Error ? e.message : e);
    return error(500, 'server_error', "That's on us. Try again in a moment.");
  }
}
