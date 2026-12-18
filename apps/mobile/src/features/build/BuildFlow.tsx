import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View, useWindowDimensions } from 'react-native';
import { CARD_IDS, cardOptions, config, fill, messages, type BuildBase, type CardId } from '@grumani/config';
import { buildProgress, GROUP_TYPES, timeLeft, type GroupType } from '@grumani/core';
import type { BuildView } from '@grumani/api';
import { SamCanvas } from '@grumani/avatar/skia';
import { Button, colour, Field, font, Notice, Page, radius, Sheet, space, TextLink } from '@grumani/ui';
import { useAppServices } from '../../shared/services';
import { useNavigation } from '../../shared/navigation';
import { useBuild, useOnce, useTick } from './useBuild';
import { CardIcon } from './CardIcon';
import { plainWith, regionOf, SamCrop, Silhouette, stateOf } from './SamViews';
import { cardLabel, cardWord, optionWord, people, say, tileLabel } from './words';

const t = messages.build;
const LOOK_DAY = 10;

/** Waiting for the first answer; with no connection, "Something went wrong." and Try again instead of a spinner. */
function Loading({ testID, failed, retry }: { testID: string; failed?: boolean; retry?: () => void }) {
  const nav = useNavigation();
  if (failed && retry) {
    return (
      <Page testID={testID} onBack={nav.back} title={config.resilience.errorTitle}>
        <Button testID={`${testID}-retry`} label={config.resilience.errorAction} onPress={retry} />
      </Page>
    );
  }
  return (
    <Page testID={testID} onBack={nav.back}>
      <ActivityIndicator color={colour.black} style={{ marginTop: space.xxl }} />
    </Page>
  );
}

/** Born while this screen was open (the 8 hours ran out, or the creator pressed Finish early): on to the reveal. */
function useBornAway(view: BuildView | null, groupId: string) {
  const nav = useNavigation();
  useEffect(() => {
    if (view && view.state !== 'building') nav.reset({ name: 'buildEntry', groupId });
  }, [view, nav, groupId]);
}

/** The lime panel with his silhouette and the "Revealed at birth" tag (Grumani-onboarding-2.png). */
export function RevealedAtBirth({ base, height, testID }: { base: BuildBase | null; height: number; testID?: string }) {
  return (
    <View testID={testID} style={{ backgroundColor: colour.limeTint, borderRadius: radius.lg + 4, alignItems: 'center', justifyContent: 'center', paddingVertical: space.md }}>
      <Silhouette base={base} height={height} />
      <View style={{ position: 'absolute', top: space.md, right: space.md, backgroundColor: colour.black, borderRadius: radius.sm, paddingHorizontal: 8, paddingVertical: 3 }}>
        <Text style={{ fontFamily: font.semibold, fontSize: 12, color: colour.lime }}>{t.revealedAtBirth}</Text>
      </View>
    </View>
  );
}

/**
 * Where does this person belong in the build right now? Creating, joining, a link, Home and the code all come here,
 * so building him always comes first (owner, 17 Dec): parts before any invite, the board while waiting, then the
 * reveal and the promise once he is born.
 */
export function BuildEntry({ groupId }: { groupId: string }) {
  const nav = useNavigation();
  const { view, seq, failed, refresh } = useBuild(groupId);
  const done = useRef(false);
  // Decide from a fresh answer only: a copy kept from earlier can be hours old (Done pressed since, or born).
  const startSeq = useRef(seq);
  useEffect(() => {
    if (!view || done.current || seq === startSeq.current) return;
    done.current = true;
    if (view.state === 'building') {
      if (view.isCreator && !view.base && view.myPicks === 0) nav.replace({ name: 'buildWho', groupId });
      else if (!view.myDone) nav.replace({ name: 'buildParts', groupId });
      else nav.replace({ name: 'buildBoard', groupId });
    } else if (view.birth && !view.birth.revealSeen) nav.replace({ name: 'reveal', groupId });
    else if (view.birth && !view.birth.promised) nav.replace({ name: 'promise', groupId });
    else nav.replace({ name: 'group', groupId });
  }, [view, seq, groupId, nav]);
  if (failed) {
    return (
      <Page testID="build-entry" onBack={nav.back} title={config.resilience.errorTitle}>
        <Button testID="build-entry-retry" label={config.resilience.errorAction} onPress={() => void refresh()} />
      </Page>
    );
  }
  return <Loading testID="build-entry" />;
}

// ---------------------------------------------------------------------------------------------------------------
// 3 · Who is he?
// ---------------------------------------------------------------------------------------------------------------

const BASE_CHOICES: { base: BuildBase; label: string; style: string }[] = [
  { base: 'm', label: t.boy, style: 'Quiff' },
  { base: 'f', label: t.girl, style: 'Long straight' },
  { base: 'n', label: t.neither, style: 'Shoulder length' },
];

export function WhoScreen({ groupId }: { groupId: string }) {
  const nav = useNavigation();
  const { api } = useAppServices();
  const { view, run } = useBuild(groupId);
  const { once } = useOnce();
  useBornAway(view, groupId);
  // Nothing is chosen for the creator: no he or she until they pick (owner, 17 Dec).
  const [chosen, setChosen] = useState<BuildBase | null>(view?.base ?? null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const { width } = useWindowDimensions();
  const cardWidth = (width - space.xl * 2 - space.sm * 2) / 3;
  const next = once(async () => {
    if (!chosen) return false;
    const base = chosen;
    setBusy(true);
    const r = await run(() => api.setBase(groupId, base));
    setBusy(false);
    if (r.ok) nav.replace({ name: 'buildParts', groupId });
    else if (r.code !== 'born') setProblem(r.message);
    return r.ok;
  });

  return (
    <Page testID="build-who" title={t.whoTitle} subtitle={t.whoLine} onBack={nav.back} footer={<Button testID="who-next" label={t.next} disabled={!chosen} busy={busy} onPress={() => void next()} />}>
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        {BASE_CHOICES.map((c) => {
          const look = { ...plainWith(c.base, {}), style: c.style, top: 'Hoodie', bottom: 'Baggy grey jeans' };
          const on = chosen === c.base;
          return (
            <Pressable
              key={c.base}
              testID={`who-${c.base}`}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              onPress={() => setChosen(c.base)}
              style={{ width: cardWidth, borderRadius: radius.lg, borderWidth: on ? 2 : 1, borderColor: on ? colour.lime : colour.grey.line, overflow: 'hidden', backgroundColor: colour.white }}
            >
              <View style={{ backgroundColor: colour.grey.bg, alignItems: 'center', paddingTop: space.sm }}>
                <SamCanvas state={stateOf({ ...look, base: c.base }, LOOK_DAY, `who-${c.base}`)} height={cardWidth * 1.75} />
              </View>
              <Text style={{ textAlign: 'center', paddingVertical: space.md, fontFamily: font.semibold, fontSize: 16, color: colour.black }}>{c.label}</Text>
            </Pressable>
          );
        })}
      </View>
      {problem ? <Notice text={problem} /> : null}
    </Page>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// 4 · Pick your parts (with 5b, the group type card, for the creator)
// ---------------------------------------------------------------------------------------------------------------

export function PartsScreen({ groupId }: { groupId: string }) {
  const nav = useNavigation();
  const { api } = useAppServices();
  const { view, run, failed, refresh } = useBuild(groupId, { poll: true });
  const [problem, setProblem] = useState<string | null>(null);
  const [typeSheet, setTypeSheet] = useState<'auto' | 'done' | null>(null);
  const [busy, setBusy] = useState(false);
  const { once } = useOnce();
  // Shown by itself at most once on this screen, even if the answer to it could not be saved (no connection).
  const autoShown = useRef(false);

  // 5b: once, the moment the creator has chosen all their parts.
  useEffect(() => {
    if (view && view.state === 'building' && view.isCreator && !view.groupTypeAsked && view.myPicks >= view.allowance && typeSheet === null && !autoShown.current) {
      autoShown.current = true;
      setTypeSheet('auto');
    }
  }, [view, typeSheet]);

  // Born while picking: the reveal.
  useBornAway(view, groupId);

  if (!view) return <Loading testID="build-parts" failed={failed} retry={() => void refresh()} />;

  const allTaken = view.myPicks === 0 && view.cards.every((c) => c.pickedBy !== null);
  if (allTaken) {
    return (
      <Page testID="build-all-taken" title={t.allTakenTitle} subtitle={say(t.allTakenLine, view, { group: view.groupName })} onBack={nav.back} footer={<Button testID="all-taken-name" label={say(t.nameHim, view)} onPress={() => nav.replace({ name: 'buildName', groupId })} />}>
        <RevealedAtBirth base={view.base} height={300} />
      </Page>
    );
  }

  const finish = once(async () => {
    setBusy(true);
    const r = await run(() => api.buildDone(groupId));
    setBusy(false);
    if (r.ok) nav.replace({ name: 'buildName', groupId });
    else if (r.code !== 'born') setProblem(r.message);
    return r.ok;
  });
  function done(typeAnswered = false) {
    if (!view) return;
    // The view captured here can be a moment old: once the type card was answered or skipped, never ask again.
    if (!typeAnswered && view.isCreator && !view.groupTypeAsked) {
      setTypeSheet('done');
      return;
    }
    void finish();
  }

  function tap(card: CardId) {
    if (!view) return;
    setProblem(null);
    const c = view.cards.find((x) => x.card === card)!;
    if (c.pickedBy && !c.pickedBy.isMe) return;
    if (!c.pickedBy && view.myPicks >= view.allowance) {
      setProblem(fill(t.allowanceFull, { a: view.allowance }));
      return;
    }
    nav.open({ name: 'buildOption', groupId, card });
  }

  return (
    <Page
      testID="build-parts"
      title={t.partsTitle}
      subtitle={fill(t.partsLine, { a: view.allowance, s: view.allowance === 1 ? '' : 's', n: view.myPicks })}
      onBack={nav.back}
      footer={<Button testID="parts-done" label={t.done} disabled={view.myPicks < 1} busy={busy} onPress={() => done()} />}
    >
      {problem ? <Notice testID="parts-problem" text={problem} /> : null}
      <View>
        {view.cards.map((c) => {
          const taken = c.pickedBy !== null && !c.pickedBy.isMe;
          return (
            <Pressable key={c.card} testID={`part-${c.card}`} accessibilityRole="button" accessibilityState={{ disabled: taken }} onPress={() => tap(c.card)} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colour.grey.line, opacity: taken ? 0.45 : 1 }}>
              <CardIcon card={c.card} active={!taken} />
              <Text style={{ flex: 1, fontFamily: font.semibold, fontSize: 16, color: colour.black }}>{cardLabel(c.card)}</Text>
              {c.myOption ? (
                <>
                  <Text style={{ fontFamily: font.regular, fontSize: 13, color: colour.grey.text2 }}>{optionWord(c.myOption)}</Text>
                  <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: colour.lime, alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ fontFamily: font.bold, fontSize: 12, color: colour.black }}>✓</Text>
                  </View>
                </>
              ) : taken ? (
                <Text style={{ fontFamily: font.regular, fontSize: 13, color: colour.grey.text3 }}>{c.pickedBy!.nickname}</Text>
              ) : (
                <Text style={{ fontFamily: font.regular, fontSize: 18, color: colour.grey.text3 }}>›</Text>
              )}
            </Pressable>
          );
        })}
      </View>
      {typeSheet ? (
        <GroupTypeSheet
          groupId={groupId}
          onDone={() => {
            const after = typeSheet;
            setTypeSheet(null);
            if (after === 'done') done(true);
          }}
        />
      ) : null}
    </Page>
  );
}

function GroupTypeSheet({ groupId, onDone }: { groupId: string; onDone: () => void }) {
  const { api } = useAppServices();
  const { view, run } = useBuild(groupId);
  const [chosen, setChosen] = useState<GroupType | null>(null);
  const [other, setOther] = useState('');
  const answered = useRef(false);
  async function send(type: GroupType | null) {
    // One answer: a double tap, or tapping a type and then the backdrop, sends it once.
    if (answered.current) return;
    answered.current = true;
    // Optional and never blocks: the sheet closes at once and the answer is saved alongside Done (no wait for it).
    void run(() => api.setGroupType(groupId, type, type === 'other' && other.trim() ? other : undefined));
    onDone();
  }
  return (
    <Sheet visible title={t.typeTitle} body={say(t.typeLine, view)} onDismiss={() => void send(null)} testID="group-type-sheet">
      {GROUP_TYPES.map((g) => (
        <Pressable
          key={g}
          testID={`type-${g}`}
          accessibilityRole="button"
          onPress={() => (g === 'other' ? setChosen('other') : void send(g))}
          style={{ borderWidth: 1, borderColor: chosen === g ? colour.lime : colour.grey.line, backgroundColor: chosen === g ? colour.limeTint : colour.white, borderRadius: radius.md, paddingHorizontal: space.lg, paddingVertical: 12 }}
        >
          <Text style={{ fontFamily: font.medium, fontSize: 15, color: colour.black }}>{messages.groupTypes[g]}</Text>
        </Pressable>
      ))}
      {chosen === 'other' ? (
        <>
          <Field testID="type-other-input" label={t.typeOtherLabel} value={other} onChangeText={setOther} maxLength={config.identity.groupNameMaxLength} />
          <Button testID="type-other-save" label={t.continue} onPress={() => void send('other')} />
        </>
      ) : null}
      <View style={{ alignItems: 'center' }}>
        <TextLink testID="type-skip" label={t.skip} onPress={() => void send(null)} />
      </View>
    </Sheet>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// 5 · Options for one card
// ---------------------------------------------------------------------------------------------------------------

const FACE_CARDS: readonly CardId[] = ['face', 'eyes', 'eyeColour', 'brows', 'nose', 'mouth'];

export function OptionScreen({ groupId, card }: { groupId: string; card: CardId }) {
  const nav = useNavigation();
  const { api } = useAppServices();
  const { view, run, failed, refresh } = useBuild(groupId);
  const { width } = useWindowDimensions();
  const { once, locked } = useOnce();
  useBornAway(view, groupId);
  const mine = view?.cards.find((c) => c.card === card)?.myOption ?? null;
  const options = cardOptions(card, view?.base ?? 'm');
  const [option, setOption] = useState<string>(mine ?? options[0]!);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  // The build arrived after this page opened (or the list changed): never keep an option that is not on it.
  const optionsKey = options.join('|');
  useEffect(() => {
    if (!options.includes(option)) setOption(mine ?? options[0]!);
  }, [optionsKey]);

  // Only this person's own choices, on the plain body (01 screen 5): never anyone else's.
  const myPicks = useMemo(() => {
    const p: Partial<Record<CardId, string>> = {};
    for (const c of view?.cards ?? []) if (c.myOption) p[c.card] = c.myOption;
    return p;
  }, [view]);
  const preview = (o: string) => stateOf(plainWith(view?.base ?? 'm', { ...myPicks, [card]: o }), LOOK_DAY, 'opt');

  const choose = once(async () => {
    setBusy(true);
    setProblem(null);
    const r = await run(() => api.pick(groupId, card, option));
    setBusy(false);
    if (r.ok) nav.back();
    else if (r.code !== 'born') setProblem(r.message);
    return r.ok;
  });
  // Back while "Choose this" is on its way would close two pages.
  const back = () => {
    if (!locked()) nav.back();
  };
  if (!view && failed) return <Loading testID="build-option" failed retry={() => void refresh()} />;

  const inner = width - space.xl * 2;
  const thumb = (inner - space.sm * 3) / 4;
  return (
    <Page
      testID="build-option"
      title={say(t.optionsTitle, view, { card: cardWord(card) })}
      onBack={back}
      footer={
        <>
          <Button testID="option-choose" label={t.chooseThis} busy={busy} onPress={() => void choose()} />
          <View style={{ alignItems: 'center', paddingTop: space.xs }}>
            <TextLink testID="option-back" label={t.back} onPress={back} />
          </View>
        </>
      }
    >
      <View style={{ backgroundColor: colour.grey.bg, borderRadius: radius.lg + 4, overflow: 'hidden', alignItems: 'center' }}>
        {FACE_CARDS.includes(card) ? (
          <SamCrop state={preview(option)} region={{ x: 105, y: 45, w: 210, h: 230 }} width={inner} height={inner * 0.85} />
        ) : (
          <View style={{ paddingVertical: space.md }}>
            <SamCanvas state={preview(option)} height={inner * 0.8} />
          </View>
        )}
        <View style={{ position: 'absolute', top: space.md, left: space.md, backgroundColor: colour.white, borderRadius: radius.sm, paddingHorizontal: 8, paddingVertical: 3 }}>
          <Text style={{ fontFamily: font.semibold, fontSize: 12, color: colour.black }}>{t.onlyYou}</Text>
        </View>
      </View>
      {problem ? <Notice testID="option-problem" text={problem} /> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        {options.map((o, i) => {
          const on = o === option;
          return (
            <Pressable key={o} testID={`option-${i}`} accessibilityRole="button" accessibilityLabel={o} accessibilityState={{ selected: on }} onPress={() => setOption(o)} style={{ borderRadius: radius.md, borderWidth: 2, borderColor: on ? colour.lime : 'transparent', overflow: 'hidden', backgroundColor: colour.grey.bg }}>
              <SamCrop state={stateOf(plainWith(view?.base ?? 'm', { [card]: o }), LOOK_DAY, `t${i}`)} region={regionOf(card)} width={thumb - 4} height={(thumb - 4) * 0.72} />
            </Pressable>
          );
        })}
      </View>
    </Page>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// 6 · Name him
// ---------------------------------------------------------------------------------------------------------------

export function NameScreen({ groupId }: { groupId: string }) {
  const nav = useNavigation();
  const { api } = useAppServices();
  const { view, run, failed, refresh } = useBuild(groupId, { poll: true });
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const { once, locked } = useOnce();
  useBornAway(view, groupId);
  if (!view) return <Loading testID="build-name" failed={failed} retry={() => void refresh()} />;
  const isCreator = view.isCreator;
  const next = () => {
    if (!locked()) nav.replace({ name: isCreator ? 'buildInvite' : 'buildBoard', groupId });
  };

  const suggest = once(async () => {
    setBusy(true);
    setProblem(null);
    const r = await run(() => api.suggestName(groupId, name));
    setBusy(false);
    if (r.ok) nav.replace({ name: isCreator ? 'buildInvite' : 'buildBoard', groupId });
    else if (r.code !== 'born') setProblem(r.message);
    return r.ok;
  });
  async function vote(id: string) {
    const r = await run(() => api.voteName(groupId, id));
    if (!r.ok) setProblem(r.message);
  }

  return (
    <Page
      testID="build-name"
      title={say(t.nameTitle, view)}
      subtitle={say(t.nameLine, view)}
      onBack={nav.back}
      footer={
        <>
          <Button testID="name-suggest" label={t.suggest} disabled={name.trim().length === 0} busy={busy} onPress={() => void suggest()} />
          <View style={{ alignItems: 'center', paddingTop: space.xs }}>
            <TextLink testID="name-skip" label={t.skip} onPress={next} />
          </View>
        </>
      }
    >
      <Field testID="name-input" placeholder={t.namePlaceholder} value={name} onChangeText={setName} maxLength={config.build.nameMaxLength} autoCapitalize="words" error={problem} />
      {view.names.length > 0 ? <Text style={{ fontFamily: font.semibold, fontSize: 13, color: colour.black }}>{t.suggestedSoFar}</Text> : null}
      {view.names.map((n) => {
        const voted = view.myVote === n.id;
        return (
          <View key={n.id} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colour.grey.line, gap: space.md }}>
            <Text style={{ flex: 1, fontFamily: font.semibold, fontSize: 16, color: colour.black }}>{n.name}</Text>
            <Text style={{ fontFamily: font.regular, fontSize: 13, color: colour.grey.text2 }}>{n.votes === 1 ? t.vote1 : fill(t.votes, { n: n.votes })}</Text>
            <Pressable testID={`name-vote-${n.name}`} accessibilityRole="button" disabled={voted} onPress={() => void vote(n.id)} style={{ borderWidth: 1, borderColor: voted ? colour.black : colour.grey.line, backgroundColor: voted ? colour.black : colour.white, borderRadius: radius.sm, paddingHorizontal: space.md, paddingVertical: 6 }}>
              <Text style={{ fontFamily: font.semibold, fontSize: 14, color: voted ? colour.white : colour.black }}>{voted ? t.voted : t.voteButton}</Text>
            </Pressable>
          </View>
        );
      })}
      <Text style={{ fontFamily: font.regular, fontSize: 13, color: colour.grey.text2 }}>{say(t.nobodyNames, view)}</Text>
    </Page>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// 7 · Invite your group
// ---------------------------------------------------------------------------------------------------------------

export function InviteScreen({ groupId }: { groupId: string }) {
  const nav = useNavigation();
  const { device } = useAppServices();
  const { view, serverNow, failed, refresh } = useBuild(groupId);
  const [copied, setCopied] = useState(false);
  useTick();
  useBornAway(view, groupId);
  if (!view) return <Loading testID="build-invite" failed={failed} retry={() => void refresh()} />;
  const time = timeLeft(view.endsAt, serverNow());
  return (
    <Page
      testID="build-invite"
      title={t.inviteTitle}
      subtitle={say(t.inviteLine, view, { time })}
      footer={
        <>
          <Button testID="invite-share" label={t.shareLink} onPress={() => void device.share(fill(t.shareMessage, { group: view.groupName, time, link: view.inviteLink }))} />
          <Button
            testID="invite-copy"
            kind="secondary"
            label={copied ? t.copied : t.copyLink}
            onPress={() => {
              void device.copy?.(view.inviteLink);
              setCopied(true);
            }}
          />
          <View style={{ alignItems: 'center', paddingTop: space.xs }}>
            <TextLink testID="invite-continue" label={t.continue} onPress={() => nav.replace({ name: 'buildBoard', groupId })} />
          </View>
        </>
      }
    >
      <RevealedAtBirth base={view.base} height={300} />
    </Page>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// 8 · Live board
// ---------------------------------------------------------------------------------------------------------------

export const NOTIFY_ASKED_KEY = 'build:notifications-asked';

function Tile({ view, card }: { view: BuildView; card: CardId }) {
  const c = view.cards.find((x) => x.card === card)!;
  const mine = c.pickedBy?.isMe ?? false;
  const picked = c.pickedBy !== null;
  return (
    <View testID={`tile-${card}`} style={{ flexBasis: '23%', flexGrow: 1, minHeight: 56, borderRadius: radius.md, borderWidth: picked ? 0 : 1, borderStyle: 'dashed', borderColor: colour.grey.border, backgroundColor: mine ? colour.lime : picked ? colour.white : 'transparent', alignItems: 'center', justifyContent: 'center', padding: 4, shadowColor: colour.black, shadowOpacity: picked && !mine ? 0.06 : 0, shadowRadius: 4, elevation: picked && !mine ? 1 : 0 }}>
      <Text numberOfLines={1} style={{ fontFamily: picked ? font.bold : font.medium, fontSize: 11, color: picked ? colour.black : colour.grey.text3 }}>
        {picked ? `✓ ${tileLabel(card)}` : tileLabel(card)}
      </Text>
      {picked ? (
        <Text numberOfLines={1} style={{ fontFamily: font.regular, fontSize: 10, color: colour.black }}>
          {mine ? t.you : c.pickedBy!.nickname}
        </Text>
      ) : null}
    </View>
  );
}

export function BoardScreen({ groupId }: { groupId: string }) {
  const nav = useNavigation();
  const { api, device, store } = useAppServices();
  const { view, serverNow, run, failed, refresh } = useBuild(groupId, { poll: true });
  const [confirm, setConfirm] = useState(false);
  const [askLine, setAskLine] = useState(false);
  useTick(15000);

  useEffect(() => {
    if (view && view.state !== 'building') nav.replace({ name: 'reveal', groupId });
  }, [view, nav, groupId]);

  // First arrival on the board: our line, then the phone's own notification box (01 screen 8).
  useEffect(() => {
    let stop = false;
    void store
      .getItem(NOTIFY_ASKED_KEY)
      .then(async (asked) => {
        if (asked || stop || !device.askNotifications) return;
        await store.setItem(NOTIFY_ASKED_KEY, '1');
        setAskLine(true);
        await device.askNotifications();
        if (!stop) setAskLine(false);
      })
      .catch(() => {});
    return () => {
      stop = true;
    };
  }, [store, device]);

  if (!view) return <Loading testID="build-board" failed={failed} retry={() => void refresh()} />;
  const now = serverNow();
  const time = timeLeft(view.endsAt, now);
  const k = view.pickedCount;
  const others = view.waitingFor;

  return (
    <Page
      testID="build-board"
      title={say(t.boardTitle, view)}
      onBack={() => nav.reset()}
      footer={
        <>
          <Button testID="board-nudge" label={t.nudge} onPress={() => void device.share(fill(t.nudgeMessage, { group: view.groupName, time, link: view.inviteLink }))} />
          {view.canFinishEarly ? <Button testID="board-finish" kind="secondary" label={t.finishEarly} onPress={() => setConfirm(true)} /> : null}
        </>
      }
    >
      <View style={{ gap: space.sm, marginTop: -space.sm }}>
        <Text testID="board-time" style={{ fontFamily: font.regular, fontSize: 14, color: colour.grey.text2 }}>
          {fill(t.timeLeft, { time })}
        </Text>
        <View style={{ height: 6, borderRadius: 3, backgroundColor: colour.grey.chip, overflow: 'hidden' }}>
          <View style={{ height: 6, width: `${Math.round(buildProgress(view.endsAt, now) * 100)}%`, backgroundColor: colour.black }} />
        </View>
      </View>
      <RevealedAtBirth base={view.base} height={150} testID="board-silhouette" />
      <Text testID="board-count" style={{ fontFamily: font.semibold, fontSize: 15, color: colour.black }}>
        {others.length > 0 ? fill(t.waitingLine, { k, people: people(others) }) : fill(t.pickedLine, { k })}
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        {CARD_IDS.map((card) => (
          <Tile key={card} view={view} card={card} />
        ))}
      </View>
      {view.recent.map((r, i) => (
        <Text key={i} style={{ fontFamily: font.regular, fontSize: 13, color: colour.grey.text2 }}>
          {say(t.added, view, { nickname: r.nickname, card: cardWord(r.card) })}
        </Text>
      ))}
      {askLine ? (
        <View testID="board-notify-line" style={{ backgroundColor: colour.white, borderRadius: radius.lg, padding: space.lg, borderWidth: 1, borderColor: colour.grey.line }}>
          <Text style={{ textAlign: 'center', fontFamily: font.semibold, fontSize: 15, color: colour.black }}>{say(t.notifyLine, view)}</Text>
        </View>
      ) : null}
      <Sheet visible={confirm} title={t.finishTitle} onDismiss={() => setConfirm(false)} testID="finish-sheet">
        <Button
          testID="finish-confirm"
          label={t.finish}
          onPress={() => {
            setConfirm(false);
            void run(() => api.finishEarly(groupId));
          }}
        />
        <Button testID="finish-cancel" kind="secondary" label={t.keepWaiting} onPress={() => setConfirm(false)} />
      </Sheet>
    </Page>
  );
}
