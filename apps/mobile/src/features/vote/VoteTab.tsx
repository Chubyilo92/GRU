import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { config, fill, messages } from '@grumani/config';
import { timeLeft, systemClock } from '@grumani/core';
import type { VoteCard } from '@grumani/api';
import { colour, font, radius, space } from '@grumani/ui';
import { usePaced } from '../../shared/poll';
import { useAppServices } from '../../shared/services';
import { CoinBurst, PointsPop } from '../../shared/rewardFx';

/**
 * The group vote "Who is most likely to..." (GRUMANI 4; Doc 2 section 5; Grumani-chat-vote.png's card), M4b. The card
 * lives in the group chat; until the chat arrives (M6a) the Chat tab shows it on its own. Names are buttons; the
 * results are hidden until you vote; then a celebration plays (points fly to the wallet) and the live tally appears
 * at once ("Mark 4, Jon 4, Luke 2"). Votes are anonymous: only the counts are shown. It closes after 8 hours.
 */
const VOTE_PACE = { fastMs: config.polling.voteMs, slowMs: config.polling.voteMs };

export function VoteTab({ groupId, name, above, bare, wake }: { /** A vote is waiting for this person: ask for it now. */ wake?: boolean; /** In the chat (M6a): only the card, and nothing at all while there is no vote. */ bare?: boolean; groupId: string; name: string; /** The spending vote card (M5). */ above?: ReactNode }) {
  const { api, device } = useAppServices();
  const [vote, setVote] = useState<VoteCard | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [party, setParty] = useState(0);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    try {
      setVote((await api.vote(groupId)).vote);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, [api, groupId]);
  // A vote lasts hours and casting one answers at once, so it is asked for rarely (config.polling.voteMs).
  usePaced(load, VOTE_PACE);
  useEffect(() => {
    if (wake) void load();
  }, [wake, load]);

  const cast = async (choice: string) => {
    if (!vote || busy) return;
    setBusy(true);
    device.buzz?.('medium');
    try {
      const v = (await api.castVote(groupId, vote.id, choice)).vote;
      setVote(v);
      device.play?.('reward');
      setParty((n) => n + 1);
    } catch {
      void load();
    } finally {
      setBusy(false);
    }
  };

  const t = messages.vote;
  if (bare && !vote) return null;
  const Frame = bare ? View : ScrollView;
  return (
    <Frame testID={bare ? 'vote-in-chat' : 'vote-tab'} {...(bare ? { style: { marginTop: space.md } } : { contentContainerStyle: { padding: space.xl, gap: space.md, flexGrow: 1 } })}>
      {above}
      {vote === undefined ? (
        failed ? (
          <Text style={{ fontFamily: font.regular, fontSize: 15, color: colour.grey.text2 }}>
            {config.resilience.errorTitle} {config.resilience.errorAction}
          </Text>
        ) : (
          <View style={{ height: 180, borderRadius: radius.lg, backgroundColor: colour.grey.soft }} />
        )
      ) : vote === null ? (
        <Text testID="vote-none" style={{ fontFamily: font.regular, fontSize: 15, color: colour.grey.text2 }}>
          {fill(t.none, { name })}
        </Text>
      ) : (
        <View testID="vote-card" style={{ backgroundColor: bare ? colour.white : colour.grey.bg, borderRadius: radius.lg + 4, padding: space.lg, gap: space.md }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ fontFamily: font.bold, fontSize: 12, color: colour.grey.text2, letterSpacing: 0.4 }}>{t.title.toUpperCase()}</Text>
            <Text testID="vote-closes" style={{ fontFamily: font.semibold, fontSize: 12, color: colour.grey.text2 }}>
              {vote.open ? fill(t.closesIn, { time: timeLeft(vote.closesAt, systemClock.now()) }) : t.closed}
            </Text>
          </View>
          <Text testID="vote-question" style={{ fontFamily: font.display, fontSize: 20, color: colour.black }}>
            {vote.question}
          </Text>
          {vote.tally === null ? (
            <>
              {vote.candidates.map((c) => (
                <Pressable key={c.userId} testID={`vote-for-${c.nickname}`} accessibilityRole="button" disabled={busy || !vote.open} onPress={() => void cast(c.userId)} style={{ backgroundColor: bare ? colour.grey.bg : colour.white, borderRadius: radius.md, paddingVertical: 14, paddingHorizontal: space.lg }}>
                  <Text style={{ fontFamily: font.semibold, fontSize: 16, color: colour.black }}>{c.nickname}</Text>
                </Pressable>
              ))}
              <Text style={{ fontFamily: font.regular, fontSize: 12, color: colour.grey.text2 }}>{t.hidden}</Text>
            </>
          ) : (
            vote.tally.map((row) => {
              const max = Math.max(1, ...vote.tally!.map((r) => r.votes));
              const mine = row.userId === vote.myChoice;
              return (
                <View key={row.userId} testID={`vote-row-${row.nickname}`} style={{ backgroundColor: bare ? colour.grey.bg : colour.white, borderRadius: radius.md, overflow: 'hidden' }}>
                  <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${(row.votes / max) * 100}%`, backgroundColor: mine ? colour.limeTint : colour.grey.soft }} />
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12, paddingHorizontal: space.lg }}>
                    <Text style={{ fontFamily: font.semibold, fontSize: 15, color: colour.black }}>{row.nickname}</Text>
                    <Text style={{ fontFamily: font.bold, fontSize: 15, color: colour.black }}>{row.votes}</Text>
                  </View>
                </View>
              );
            })
          )}
          <Text style={{ fontFamily: font.regular, fontSize: 12, color: colour.grey.text2 }}>{vote.voters === 1 ? t.oneVote : fill(t.votes, { n: vote.voters })}</Text>
        </View>
      )}
      {party > 0 ? (
        <>
          <CoinBurst key={`c${party}`} count={3} x={200} y={260} toX={340} toY={10} onCoin={() => device.buzz?.('light')} />
          <PointsPop key={`p${party}`} testID="vote-points" text={`+${config.points.vote}`} x={200} y={220} />
        </>
      ) : null}
    </Frame>
  );
}
