import type { BuildView, InvitePreview } from '@grumani/api';
import { createWebApi, WebApiError } from './api';
import { CARD_IDS, cardOptions, config, fill, lookFromPicks, messages, PLAIN_LOOK, drawBase, type BuildBase, type BuiltLook, type CardId } from '@grumani/config';
import { buildProgress, checkNickname, GROUP_TYPES, partAllowance, pronouns, systemClock, timeLeft, type GroupType } from '@grumani/core';
import { stackFor, type Moment } from './layers';

/**
 * The web build page (01-WEB-AND-ONBOARDING Flows 1 and 3): no download, no sign-in. An invisible account is made in
 * the browser (Supabase anonymous sign-in), checked by Cloudflare Turnstile on the server, and given a personal code.
 * Everything else is the same /v1 API the app uses; the server owns the truth. Care happens only in the app, so the web
 * ends on the status page. Collects only the nickname (and the code); no tracking (01 section 2).
 */
declare const SUPABASE_URL: string;
declare const SUPABASE_KEY: string;
declare const TURNSTILE_SITE_KEY: string;

const t = messages.build;
const IPHONE = 'https://apps.apple.com/app/id6848200022';
const ANDROID = 'https://play.google.com/store/apps/details?id=app.grumani';
const app = document.getElementById('app')!;

// ------------------------------------------------------------------------------------------------ saved in the browser
interface Saved {
  access?: string;
  refresh?: string;
  expires?: number;
  personalCode?: string;
  /** groups this browser has built in, and whether the offer screen was shown */
  offered?: Record<string, boolean>;
  last?: string;
}
const KEY = 'grumani-web';
function load(): Saved {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Saved;
  } catch {
    return {};
  }
}
function save(patch: Partial<Saved>) {
  const next = { ...load(), ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Private browsing: the code on screen still brings the parts back.
  }
}

// ------------------------------------------------------------------------------------------------ the invisible account
async function auth(path: string, body: unknown): Promise<{ access_token: string; refresh_token: string; expires_in: number }> {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/${path}`, { method: 'POST', headers: { apikey: SUPABASE_KEY, 'content-type': 'application/json' }, body: JSON.stringify(body) });
  if (!res.ok) throw new Error('auth');
  return res.json();
}
function keep(s: { access_token: string; refresh_token: string; expires_in: number }) {
  save({ access: s.access_token, refresh: s.refresh_token, expires: systemClock.now().getTime() + (s.expires_in - 60) * 1000 });
}
async function token(): Promise<string | null> {
  const s = load();
  if (s.access && s.expires && s.expires > systemClock.now().getTime()) return s.access;
  if (s.refresh) {
    try {
      keep(await auth('token?grant_type=refresh_token', { refresh_token: s.refresh }));
      return load().access ?? null;
    } catch {
      return null;
    }
  }
  return null;
}

const api = createWebApi(`${SUPABASE_URL}/functions/v1/api`, SUPABASE_KEY, token);

/**
 * The "are you a person" check takes a few seconds, so it starts in the background as soon as a page with a "Let's
 * build" button opens (owner, 18 Dec: the button sat for 8 seconds). A token is single-use and lasts 5 minutes; one
 * older than 4 minutes is not used. Nothing is created by this: the account is only made when the button is pressed.
 */
let warmCheck: { token: Promise<string>; at: number } | null = null;
function warmTurnstile(): void {
  if (warmCheck && systemClock.now().getTime() - warmCheck.at < 240_000) return;
  const token = fetchTurnstileToken();
  warmCheck = { token, at: systemClock.now().getTime() };
  token.catch(() => {
    if (warmCheck?.token === token) warmCheck = null;
  });
}
function turnstileToken(): Promise<string> {
  const ready = warmCheck && systemClock.now().getTime() - warmCheck.at < 240_000 ? warmCheck.token : null;
  warmCheck = null;
  // A warm check that failed in the background gets one fresh try.
  return ready ? ready.catch(() => fetchTurnstileToken()) : fetchTurnstileToken();
}
function busy(id: string, on: boolean): void {
  const b = $<HTMLButtonElement>(id);
  b.disabled = on;
  b.classList.toggle('busy', on);
  b.setAttribute('aria-busy', String(on));
}

function fetchTurnstileToken(): Promise<string> {
  // The local screenshot server (apps/web/dev-server.ts) has no Cloudflare: its fake check takes 'human'.
  if (TURNSTILE_SITE_KEY === 'dev') return Promise.resolve('human');
  return new Promise((resolve, reject) => {
    const w = window as unknown as { turnstile?: { render: (el: HTMLElement, o: Record<string, unknown>) => void }; onTurnstile?: () => void };
    const go = () => {
      const box = document.createElement('div');
      box.style.display = 'none';
      document.body.appendChild(box);
      w.turnstile!.render(box, { sitekey: TURNSTILE_SITE_KEY, callback: (tok: string) => resolve(tok), 'error-callback': () => reject(new Error('bot')) });
    };
    if (w.turnstile) return go();
    w.onTurnstile = go;
    const s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=onTurnstile';
    s.async = true;
    s.onerror = () => reject(new Error('bot'));
    document.head.appendChild(s);
  });
}

/** An invisible account and a personal code, made once per browser (the first tap after the 13+ button). */
async function ensureAccount(): Promise<void> {
  if (!(await token())) keep(await auth('signup', { data: {} }));
  if (!load().personalCode) {
    const { personalCode } = await api.webGuest(await turnstileToken());
    save({ personalCode });
  }
}

// ------------------------------------------------------------------------------------------------ drawing helpers
const esc = (s: string | number): string => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
function say(text: string, v: { base: BuildBase | null; name: string } | null, values: Record<string, string | number> = {}) {
  return fill(text, { ...pronouns(v?.base ?? null), name: v?.name ?? 'Sam', ...values });
}
const cardWord = (c: CardId) => messages.cards[c].toLocaleLowerCase();

/** The layer pictures that exist (a layer that draws nothing for a choice has no picture): never ask for a missing one. */
let layerFiles: Set<string> | null = null;
const layersReady = fetch('/sam/layers/manifest.json')
  .then((r) => r.json() as Promise<{ files: string[] }>)
  .then((m) => void (layerFiles = new Set(m.files)))
  .catch(() => undefined);

function samHtml(look: BuiltLook, m: Moment, cls = ''): string {
  const files = stackFor(m, look).filter((f) => !layerFiles || layerFiles.has(f));
  return `<div class="sam ${cls}">${files.map((f) => `<img src="/sam/layers/${f}" alt="" onerror="this.remove()">`).join('')}</div>`;
}
const plain = (base: BuildBase | null, picks: Partial<Record<CardId, string>> = {}): BuiltLook => {
  const b = base ?? 'm';
  return lookFromPicks(b, picks, { ...PLAIN_LOOK[drawBase(b)], base: b });
};
function revealed(base: BuildBase | null, cls = ''): string {
  return `<div class="panel ${cls}">${samHtml(plain(base), 'build', 'silhouette')}<span class="tag dark">${esc(t.revealedAtBirth)}</span></div>`;
}
const header = () => `<header class="top"><a class="mini-logo" href="/"><b>gr</b>umani<i>.</i></a><a class="get" href="${storeLink()}">${esc(t.getTheApp)}</a></header>`;
const isIphone = () => /iPhone|iPad|iPod/.test(navigator.userAgent);
const isAndroid = () => /Android/.test(navigator.userAgent);
const storeLink = () => (isAndroid() ? ANDROID : IPHONE);

function screen(html: string, opts: { back?: () => void; footer?: string; plainHeader?: boolean } = {}) {
  app.innerHTML = `${opts.plainHeader === false ? '' : header()}${opts.back ? '<button class="back" aria-label="Back">‹</button>' : ''}<main>${html}</main>${opts.footer ? `<div class="foot">${opts.footer}</div>` : ''}`;
  if (opts.back) app.querySelector<HTMLButtonElement>('.back')!.onclick = opts.back;
  window.scrollTo(0, 0);
}
const $ = <T extends HTMLElement = HTMLElement>(sel: string) => app.querySelector<T>(sel)!;
function problem(text: string) {
  const p = app.querySelector('.problem');
  if (p) p.textContent = text;
}
const errorText = (e: unknown) => (e instanceof WebApiError ? e.message : `${config.resilience.errorTitle} That's on us.`);
const codeBox = (code: string) => `<p class="label">${esc(messages.code.pageTitle)}</p><div class="code"><b>${esc(code)}</b><button class="copy" data-copy="${esc(code)}">Copy</button></div>`;
function wireCopy() {
  app.querySelectorAll<HTMLButtonElement>('[data-copy]').forEach((b) => {
    b.onclick = () => {
      void navigator.clipboard?.writeText(b.dataset.copy!);
      b.textContent = t.copied;
    };
  });
}

let poll: number | undefined;
const stopPoll = () => window.clearInterval(poll);

// ------------------------------------------------------------------------------------------------ Flow 1 · 2 Your group
function splitLine(n: number): string {
  const y = messages.yourGroup;
  const { base, extraFor } = partAllowance(n);
  if (n === 1) return y.splitOne;
  if (extraFor === 0) return fill(y.splitEven, { b: base, s: base === 1 ? '' : 's' });
  return fill(y.splitUneven, { r: extraFor, b1: base + 1, rest: n - extraFor, b: base });
}

function yourGroup() {
  const y = messages.yourGroup;
  let size: number = config.identity.defaultGroupSize;
  screen(
    `<h1>${esc(y.title)}</h1><p class="sub">${esc(y.subtitle)}</p>
     <label>${esc(y.nicknameLabel)}<input id="nick" maxlength="${config.identity.nicknameMaxLength}" placeholder="${esc(y.nicknamePlaceholder)}" autocomplete="nickname"></label><p class="hint">${esc(y.nicknameHint)}</p>
     <label>${esc(y.groupLabel)}<input id="group" maxlength="${config.identity.groupNameMaxLength}" placeholder="${esc(y.groupPlaceholder)}"></label>
     <p class="label">${esc(y.sizeLabel)}</p><div class="stepper"><button id="minus" aria-label="Fewer">−</button><b id="size">${size}</b><button id="plus" aria-label="More">+</button></div><p class="hint" id="split">${esc(splitLine(size))}</p>
     <p class="problem"></p>`,
    { back: () => (location.href = '/'), footer: `<button class="btn" id="next" disabled>${esc(y.next)}</button>` },
  );
  const step = (d: number) => {
    size = Math.max(1, Math.min(12, size + d));
    $('#size').textContent = String(size);
    $('#split').textContent = splitLine(size);
  };
  $('#minus').onclick = () => step(-1);
  $('#plus').onclick = () => step(1);
  const nick = $<HTMLInputElement>('#nick');
  nick.oninput = () => ($<HTMLButtonElement>('#next').disabled = !checkNickname(nick.value).ok);
  if (!load().personalCode) warmTurnstile();
  $<HTMLButtonElement>('#next').onclick = async () => {
    busy('#next', true);
    try {
      await ensureAccount();
      const g = await api.createGroup({ nickname: nick.value, groupName: $<HTMLInputElement>('#group').value, groupSize: size, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/London' });
      save({ last: g.id });
      who(g.id);
    } catch (e) {
      problem(errorText(e));
      busy('#next', false);
    }
  };
}

// ------------------------------------------------------------------------------------------------ 3 Who is he?
function who(groupId: string) {
  // Nothing preselected: no he or she until the creator picks (owner, 17 Dec).
  let chosen: BuildBase | null = null;
  const looks: Record<BuildBase, BuiltLook> = {
    m: { ...plain('m'), top: 'Hoodie', bottom: 'Baggy grey jeans' },
    f: { ...plain('f'), style: 'Long straight', top: 'Hoodie', bottom: 'Baggy grey jeans' },
    n: { ...plain('n'), style: 'Shoulder length', top: 'Hoodie', bottom: 'Baggy grey jeans' },
  };
  const draw = () => {
    screen(
      `<h1>${esc(t.whoTitle)}</h1><p class="sub">${esc(t.whoLine)}</p>
       <div class="bases">${(['m', 'f', 'n'] as BuildBase[])
         .map((b) => `<button class="base ${b === chosen ? 'on' : ''}" data-base="${b}">${samHtml(looks[b], 'build')}<span>${esc(b === 'm' ? t.boy : b === 'f' ? t.girl : t.neither)}</span></button>`)
         .join('')}</div><p class="problem"></p>`,
      { back: () => routeBuild(groupId), footer: `<button class="btn" id="next" ${chosen ? '' : 'disabled'}>${esc(t.next)}</button>` },
    );
    app.querySelectorAll<HTMLButtonElement>('[data-base]').forEach((b) => (b.onclick = () => ((chosen = b.dataset.base as BuildBase), draw())));
    $('#next').onclick = async () => {
      if (!chosen) return;
      try {
        await api.setBase(groupId, chosen);
        parts(groupId);
      } catch (e) {
        problem(errorText(e));
      }
    };
  };
  draw();
}

// ------------------------------------------------------------------------------------------------ 4 Pick your parts
async function parts(groupId: string, note = ''): Promise<void> {
  stopPoll();
  let v: BuildView;
  try {
    v = await api.build(groupId);
  } catch (e) {
    return failed(e, () => parts(groupId));
  }
  if (v.state !== 'building') return routeBuild(groupId);
  if (v.myPicks === 0 && v.cards.every((c) => c.pickedBy)) {
    screen(`<h1>${esc(t.allTakenTitle)}</h1><p class="sub">${esc(say(t.allTakenLine, v, { group: v.groupName }))}</p>${revealed(v.base, 'big')}`, {
      back: () => routeBuild(groupId),
      footer: `<button class="btn" id="name">${esc(say(t.nameHim, v))}</button>`,
    });
    $('#name').onclick = () => nameHim(groupId);
    return;
  }
  screen(
    `<h1>${esc(t.partsTitle)}</h1><p class="sub">${esc(fill(t.partsLine, { a: v.allowance, s: v.allowance === 1 ? '' : 's', n: v.myPicks }))}</p><p class="problem">${esc(note)}</p>
     <ul class="rows">${v.cards
       .map((c) => {
         const taken = c.pickedBy && !c.pickedBy.isMe;
         const right = c.myOption ? `<span class="opt">${esc(c.myOption.toLocaleLowerCase())}</span><i class="tick">✓</i>` : taken ? `<span class="opt">${esc(c.pickedBy!.nickname)}</span>` : '<span class="chev">›</span>';
         return `<li><button class="row ${taken ? 'taken' : ''}" data-card="${c.card}" ${taken ? 'disabled' : ''}><span class="name">${esc(messages.cards[c.card])}</span>${right}</button></li>`;
       })
       .join('')}</ul>`,
    { back: () => routeBuild(groupId), footer: `<button class="btn" id="done" ${v.myPicks < 1 ? 'disabled' : ''}>${esc(t.done)}</button>` },
  );
  app.querySelectorAll<HTMLButtonElement>('[data-card]').forEach((b) => {
    b.onclick = () => {
      const c = v.cards.find((x) => x.card === b.dataset.card)!;
      if (!c.pickedBy && v.myPicks >= v.allowance) return problem(fill(t.allowanceFull, { a: v.allowance }));
      option(groupId, v, c.card);
    };
  });
  $('#done').onclick = async () => {
    if (v.isCreator && !v.groupTypeAsked) return groupType(groupId, true);
    try {
      await api.buildDone(groupId);
      nameHim(groupId);
    } catch (e) {
      problem(errorText(e));
    }
  };
  typeView = v;
  if (v.isCreator && !v.groupTypeAsked && v.myPicks >= v.allowance) groupType(groupId, false);
}

// ------------------------------------------------------------------------------------------------ 5 Options for one card
const FACE: readonly CardId[] = ['face', 'eyes', 'eyeColour', 'brows', 'nose', 'mouth'];
function cropClass(card: CardId): string {
  if (['eyes', 'eyeColour', 'brows'].includes(card)) return 'crop-eyes';
  if (['nose', 'mouth'].includes(card)) return 'crop-lower';
  if (card === 'top') return 'crop-top';
  if (card === 'bottoms') return 'crop-bottoms';
  if (card === 'shoes') return 'crop-shoes';
  return 'crop-head';
}
function option(groupId: string, v: BuildView, card: CardId) {
  const mine: Partial<Record<CardId, string>> = {};
  for (const c of v.cards) if (c.myOption) mine[c.card] = c.myOption;
  const options = cardOptions(card, v.base ?? 'm');
  let chosen = v.cards.find((c) => c.card === card)?.myOption ?? options[0]!;
  const preview = () => `<div class="preview ${FACE.includes(card) ? 'crop-head' : ''}">${samHtml(plain(v.base, { ...mine, [card]: chosen }), 'build')}<span class="tag">${esc(t.onlyYou)}</span></div>`;
  screen(
    `<h1>${esc(say(t.optionsTitle, v, { card: cardWord(card) }))}</h1><div id="pv">${preview()}</div><p class="problem"></p>
     <div class="grid">${options.map((o, i) => `<button class="thumb ${cropClass(card)} ${o === chosen ? 'on' : ''}" data-i="${i}" aria-label="${esc(o)}">${samHtml(plain(v.base, { [card]: o }), 'build')}</button>`).join('')}</div>`,
    { back: () => parts(groupId), footer: `<button class="btn" id="choose">${esc(t.chooseThis)}</button><button class="link" id="back2">${esc(t.back)}</button>` },
  );
  app.querySelectorAll<HTMLButtonElement>('[data-i]').forEach((b) => {
    b.onclick = () => {
      chosen = options[Number(b.dataset.i)]!;
      app.querySelectorAll('.thumb').forEach((x) => x.classList.toggle('on', x === b));
      $('#pv').innerHTML = preview();
    };
  });
  $('#back2').onclick = () => parts(groupId);
  $('#choose').onclick = async () => {
    try {
      await api.pick(groupId, card, chosen);
      parts(groupId);
    } catch (e) {
      problem(errorText(e));
    }
  };
}

// ------------------------------------------------------------------------------------------------ 5b What kind of group?
let typeView: { base: BuildBase | null; name: string } | null = null;
function groupType(groupId: string, thenName: boolean) {
  const sheet = document.createElement('div');
  sheet.className = 'sheet-bg';
  sheet.innerHTML = `<div class="sheet"><h2>${esc(t.typeTitle)}</h2><p class="sub">${esc(say(t.typeLine, typeView))}</p>${GROUP_TYPES.map((g) => `<button class="choice" data-type="${g}">${esc(messages.groupTypes[g])}</button>`).join('')}<div id="other"></div><button class="link" id="skip">${esc(t.skip)}</button></div>`;
  app.appendChild(sheet);
  const send = async (type: GroupType | null, other?: string) => {
    try {
      await api.setGroupType(groupId, type, other);
    } catch {
      // Skippable: never blocks the build.
    }
    sheet.remove();
    if (thenName) {
      await api.buildDone(groupId).catch(() => null);
      void nameHim(groupId);
    } else void parts(groupId);
  };
  sheet.querySelectorAll<HTMLButtonElement>('[data-type]').forEach((b) => {
    b.onclick = () => {
      if (b.dataset.type !== 'other') return void send(b.dataset.type as GroupType);
      sheet.querySelector('#other')!.innerHTML = `<label>${esc(t.typeOtherLabel)}<input id="otherText" maxlength="30"></label><button class="btn" id="otherSave">${esc(t.continue)}</button>`;
      sheet.querySelector<HTMLButtonElement>('#otherSave')!.onclick = () => void send('other', sheet.querySelector<HTMLInputElement>('#otherText')!.value || undefined);
    };
  });
  sheet.querySelector<HTMLButtonElement>('#skip')!.onclick = () => void send(null);
}

// ------------------------------------------------------------------------------------------------ 6 Name him
async function nameHim(groupId: string): Promise<void> {
  let v: BuildView;
  try {
    v = await api.build(groupId);
  } catch (e) {
    return failed(e, () => nameHim(groupId));
  }
  const next = () => (v.isCreator ? invite(groupId) : offer(groupId));
  const draw = () => {
    screen(
      `<h1>${esc(say(t.nameTitle, v))}</h1><p class="sub">${esc(say(t.nameLine, v))}</p>
       <input id="name" maxlength="${config.build.nameMaxLength}" placeholder="${esc(t.namePlaceholder)}"><p class="problem"></p>
       ${v.names.length ? `<p class="label">${esc(t.suggestedSoFar)}</p>` : ''}
       <ul class="names">${v.names.map((n) => `<li><b>${esc(n.name)}</b><span>${esc(n.votes === 1 ? t.vote1 : fill(t.votes, { n: n.votes }))}</span><button class="vote ${v.myVote === n.id ? 'on' : ''}" data-vote="${esc(n.id)}">${esc(v.myVote === n.id ? t.voted : t.voteButton)}</button></li>`).join('')}</ul>
       <p class="hint">${esc(say(t.nobodyNames, v))}</p>`,
      { back: () => parts(groupId), footer: `<button class="btn" id="suggest" disabled>${esc(t.suggest)}</button><button class="link" id="skip">${esc(t.skip)}</button>` },
    );
    const input = $<HTMLInputElement>('#name');
    input.oninput = () => ($<HTMLButtonElement>('#suggest').disabled = !input.value.trim());
    $('#suggest').onclick = async () => {
      try {
        await api.suggestName(groupId, input.value);
        next();
      } catch (e) {
        problem(errorText(e));
      }
    };
    $('#skip').onclick = next;
    app.querySelectorAll<HTMLButtonElement>('[data-vote]').forEach((b) => {
      b.onclick = async () => {
        try {
          v = await api.voteName(groupId, b.dataset.vote!);
          draw();
        } catch (e) {
          problem(errorText(e));
        }
      };
    });
  };
  draw();
}

// ------------------------------------------------------------------------------------------------ 7 Invite, 8 The offer
async function invite(groupId: string) {
  const v = await api.build(groupId);
  const time = timeLeft(v.endsAt, new Date(v.serverTime));
  screen(`<h1>${esc(t.inviteTitle)}</h1><p class="sub">${esc(say(t.inviteLine, v, { time }))}</p>${revealed(v.base, 'big')}`, {
    footer: `<button class="btn" id="share">${esc(t.shareLink)}</button><button class="btn secondary" id="copy">${esc(t.copyLink)}</button><button class="link" id="cont">${esc(t.continue)}</button>`,
  });
  const message = fill(t.shareMessage, { group: v.groupName, time, link: v.inviteLink });
  $('#share').onclick = () => {
    const n = navigator as Navigator & { share?: (d: { text: string }) => Promise<void> };
    if (n.share) void n.share({ text: message }).catch(() => {});
    else void navigator.clipboard?.writeText(message);
  };
  $('#copy').onclick = () => {
    void navigator.clipboard?.writeText(v.inviteLink);
    $('#copy').textContent = t.copied;
  };
  $('#cont').onclick = () => offer(groupId);
}

function storeButtons(): string {
  if (isIphone()) return `<a class="btn" href="${IPHONE}">${esc(t.offerYes)}</a>`;
  if (isAndroid()) return `<a class="btn" href="${ANDROID}">${esc(t.offerYes)}</a>`;
  return `<div class="stores"><a class="btn" href="${IPHONE}">iPhone</a><a class="btn" href="${ANDROID}">Android</a></div><p class="hint center">${esc(t.openOnPhone)}</p>`;
}

async function offer(groupId: string) {
  const saved = load();
  if (saved.offered?.[groupId]) return board(groupId);
  save({ offered: { ...saved.offered, [groupId]: true } });
  const v = await api.build(groupId);
  screen(`<h1>${esc(say(t.offerTitle, v))}</h1><p class="sub">${esc(say(t.offerLine, v))}</p>${revealed(v.base, 'big')}${codeBox(load().personalCode ?? '')}<p class="hint">${esc(t.codeBringsBack)}</p>`, {
    footer: `${storeButtons()}<button class="link" id="notnow">${esc(t.notNow)}</button>`,
  });
  wireCopy();
  $('#notnow').onclick = () => board(groupId);
}

// ------------------------------------------------------------------------------------------------ 9 Live board
async function board(groupId: string): Promise<void> {
  stopPoll();
  const draw = async () => {
    let v: BuildView;
    try {
      v = await api.build(groupId);
    } catch {
      return;
    }
    if (v.state !== 'building') {
      stopPoll();
      return reveal(groupId, v);
    }
    const now = new Date(v.serverTime);
    const time = timeLeft(v.endsAt, now);
    const count = v.waitingFor.length ? fill(t.waitingLine, { k: v.pickedCount, people: v.waitingFor.join(` ${t.and} `) }) : fill(t.pickedLine, { k: v.pickedCount });
    screen(
      `<h1>${esc(say(t.boardTitle, v))}</h1><p class="sub">${esc(fill(t.timeLeft, { time }))}</p><div class="bar"><i style="width:${Math.round(buildProgress(v.endsAt, now) * 100)}%"></i></div>
       ${revealed(v.base)}<p class="count">${esc(count)}</p>
       <div class="tiles">${CARD_IDS.map((card) => {
         const c = v.cards.find((x) => x.card === card)!;
         const label = card === 'extra' ? messages.cardTiles.extra : messages.cards[card];
         return c.pickedBy ? `<div class="tile picked ${c.pickedBy.isMe ? 'mine' : ''}"><b>✓ ${esc(label)}</b><span>${esc(c.pickedBy.isMe ? t.you : c.pickedBy.nickname)}</span></div>` : `<div class="tile"><span>${esc(label)}</span></div>`;
       }).join('')}</div>
       ${v.recent.map((r) => `<p class="hint">${esc(say(t.added, v, { nickname: r.nickname, card: cardWord(r.card) }))}</p>`).join('')}
       ${codeBox(load().personalCode ?? '')}`,
      {
        footer: `<div class="pair"><button class="btn" id="nudge">${esc(t.nudge)}</button>${v.canFinishEarly ? `<button class="btn secondary" id="finish">${esc(t.finishEarly)}</button>` : ''}</div><a class="btn secondary" href="${storeLink()}">${esc(t.getApp)}</a>`,
      },
    );
    wireCopy();
    $('#nudge').onclick = () => {
      const msg = fill(t.nudgeMessage, { group: v.groupName, time, link: v.inviteLink });
      const n = navigator as Navigator & { share?: (d: { text: string }) => Promise<void> };
      if (n.share) void n.share({ text: msg }).catch(() => {});
      else void navigator.clipboard?.writeText(msg);
    };
    const finish = app.querySelector<HTMLButtonElement>('#finish');
    if (finish) {
      finish.onclick = () => {
        stopPoll();
        const sheet = document.createElement('div');
        sheet.className = 'sheet-bg';
        sheet.innerHTML = `<div class="sheet"><h2>${esc(t.finishTitle)}</h2><button class="btn" id="yes">${esc(t.finish)}</button><button class="btn secondary" id="no">${esc(t.keepWaiting)}</button></div>`;
        app.appendChild(sheet);
        sheet.querySelector<HTMLButtonElement>('#yes')!.onclick = async () => {
          try {
            reveal(groupId, await api.finishEarly(groupId));
          } catch {
            void board(groupId);
          }
        };
        sheet.querySelector<HTMLButtonElement>('#no')!.onclick = () => void board(groupId);
      };
    }
  };
  await draw();
  poll = window.setInterval(() => void draw(), 5000);
}

// ------------------------------------------------------------------------------------------------ 10 Reveal, 11 Status page
function reveal(groupId: string, v: BuildView): void {
  stopPoll();
  if (!v.birth) return void board(groupId);
  const look = v.birth.look;
  const one = () => {
    screen(
      `<div class="reveal" id="tap"><span class="tag lime">${esc(t.yourGoal)}</span><h1 class="center">${esc(say(t.revealOne, v))}</h1><div class="turn-in">${samHtml(look, 'goal', 'hero')}</div></div>`,
      { plainHeader: false },
    );
    // The first line stays for its reading time (GRUMANI 10), then rock bottom drops in; a tap goes on sooner.
    const line = say(t.revealOne, v);
    const wait = 900 + (1.5 + 0.3 * line.split(/\s+/).length) * 1000;
    const timer = setTimeout(two, wait);
    $('#tap').onclick = () => {
      clearTimeout(timer);
      two();
    };
  };
  const two = () => {
    screen(`<div class="reveal dark shake" id="tap"><span class="tag">${esc(t.day0)}</span><h1 class="center">${esc(say(t.revealTwo, v))}</h1><div class="drop">${samHtml(look, 'day0', 'hero')}</div></div>`, { plainHeader: false });
    $('#tap').onclick = three;
  };
  const three = () => {
    screen(`<h1>${esc(say(t.revealThree, v))}</h1><p class="sub">${esc(say(t.lookingAfter, v))}</p>${people(v)}${samHtml(look, 'day0', 'mid')}`, {
      footer: `<button class="btn" id="cont">${esc(t.continue)}</button>`,
    });
    $('#cont').onclick = () => {
      void api.revealSeen(groupId).catch(() => null);
      status(v);
    };
  };
  if (v.birth.revealSeen) return status(v);
  one();
}

const people = (v: BuildView) => `<ul class="people">${v.members.map((m) => `<li><i>${esc(m.initial)}</i><b>${esc(m.nickname)}</b></li>`).join('')}</ul>`;

function status(v: BuildView) {
  // Nothing else on the page can be tapped: all care is locked (01 Flow 1 screen 11).
  screen(`<div class="room">${samHtml(v.birth!.look, 'day0', 'mid')}</div><h1>${esc(say(t.statusTitle, v))}</h1><p class="sub">${esc(t.day0)}.</p><p class="label">${esc(say(t.lookingAfter, v))}</p>${people(v)}`, {
    footer: `<a class="btn" href="${storeLink()}">${esc(say(t.download, v))}</a>`,
  });
}

// ------------------------------------------------------------------------------------------------ Flow 3 · 1 Invite page
async function invitePage(code: string): Promise<void> {
  let p: InvitePreview;
  try {
    p = await api.invite(code);
  } catch (e) {
    return failed(e, () => invitePage(code));
  }
  const v = { base: p.base, name: p.name ?? 'Sam' };
  const startOwn = `<a class="btn" href="/start/">${esc(messages.refused.startOwn)}</a>`;
  if (p.result === 'full') {
    return screen(`<div class="panel lime">${samHtml(plain(p.base), 'goal')}<span class="tag dark">${esc(messages.refused.fullTag)}</span></div><h1 class="center">${esc(messages.refused.fullTitle)}</h1><p class="sub center">${esc(fill(messages.refused.fullLine, { group: p.groupName ?? '' }))}</p>`, { footer: startOwn });
  }
  if (p.result !== 'open' && p.result !== 'born') {
    const line = p.result === 'link_changed' ? messages.refused.linkChanged : p.result === 'group_deleted' ? messages.refused.deleted : messages.code.notFound;
    return screen(`<h1>${esc(line)}</h1>`, { footer: startOwn });
  }
  // Someone already in the group (this browser) goes straight to where they belong.
  if (await token()) {
    try {
      const mine = await api.redeem({ code });
      if (mine.result === 'joined' && mine.alreadyMember) return routeBuild(mine.groupId);
    } catch {
      // Not in it yet.
    }
  }
  if (p.result === 'born') {
    return screen(`<div class="panel">${samHtml(plain(p.base), 'day0')}</div><h1 class="center">${esc(say(t.bornTitle, v))}</h1><p class="sub center">${esc(say(t.bornWebLine, v, { group: p.groupName ?? '' }))}</p>`, {
      footer: `<a class="btn" href="${storeLink()}">${esc(t.downloadGrumani)}</a>`,
    });
  }
  screen(
    `<h1>${esc(fill(t.invitedTitle, { nickname: p.creatorNickname ?? '' }))}</h1>${revealed(p.base, 'big')}<p class="count">${esc(fill(t.invitedLine, { k: p.pickedCount, n: 12, time: timeLeft(p.endsAt ?? p.serverTime, new Date(p.serverTime)) }))}</p><p class="hint">${esc(t.invitedSmall)}</p><p class="problem"></p>`,
    { footer: `<button class="btn" id="go">${esc(t.letsBuild)}</button><p class="hint center">${esc(t.agree)}</p>` },
  );
  if (!load().personalCode) warmTurnstile();
  $('#go').onclick = async () => {
    busy('#go', true);
    try {
      await ensureAccount();
      nickname(code);
    } catch (e) {
      problem(errorText(e));
      busy('#go', false);
    }
  };
}

// ------------------------------------------------------------------------------------------------ Flow 3 · 2 Your name
function nickname(code: string) {
  const n = messages.nickname;
  screen(`<h1>${esc(n.title)}</h1><p class="sub">${esc(t.thatsAll)}</p><label>${esc(n.label)}<input id="nick" maxlength="${config.identity.nicknameMaxLength}" placeholder="${esc(n.placeholder)}"></label><p class="hint">${esc(n.hint)}</p><p class="problem"></p>`, {
    back: () => invitePage(code),
    footer: `<button class="btn" id="go" disabled>${esc(n.continue)}</button>`,
  });
  const input = $<HTMLInputElement>('#nick');
  input.oninput = () => ($<HTMLButtonElement>('#go').disabled = !checkNickname(input.value).ok);
  $('#go').onclick = async () => {
    try {
      const r = await api.redeem({ code, nickname: input.value });
      if (r.result === 'joined') {
        save({ last: r.groupId });
        return routeBuild(r.groupId);
      }
      if (r.result === 'nickname_taken') return problem(fill(n.taken, { nickname: r.nickname }));
      if (r.result === 'refused') return invitePage(code);
      problem(messages.code.notFound);
    } catch (e) {
      problem(errorText(e));
    }
  };
}

// ------------------------------------------------------------------------------------------------ where does this person belong?
async function routeBuild(groupId: string): Promise<void> {
  let v: BuildView;
  try {
    v = await api.build(groupId);
  } catch (e) {
    return failed(e, () => routeBuild(groupId));
  }
  if (v.state === 'building') {
    if (v.isCreator && !v.base && v.myPicks === 0) return who(groupId);
    if (!v.myDone) return parts(groupId);
    return board(groupId);
  }
  return reveal(groupId, v);
}

function failed(e: unknown, retry: () => void) {
  screen(`<h1>${esc(config.resilience.errorTitle)}</h1><p class="sub">${esc(errorText(e))}</p>`, { footer: `<button class="btn" id="retry">${esc(config.resilience.errorAction)}</button>` });
  $('#retry').onclick = retry;
}

// ------------------------------------------------------------------------------------------------ start
const invited = /#i=([A-Z0-9]{8})/i.exec(location.hash)?.[1];
if (invited) void layersReady.then(() => invitePage(invited.toUpperCase()));
else if (load().last && load().access) void layersReady.then(() => routeBuild(load().last!));
else yourGroup();
