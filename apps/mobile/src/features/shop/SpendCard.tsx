import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { fill, messages, shopItem } from '@grumani/config';
import { chipInAmounts, timeLeft } from '@grumani/core';
import type { SpendVote } from '@grumani/api';
import { Button, colour, font, Notice, radius, Sheet, space } from '@grumani/ui';
import { ItemTile } from '../../shared/itemArt';
import { useAppServices } from '../../shared/services';
import { useShop } from '../../shared/shop';

/**
 * The spending vote (02 section 7; Grumani-chat-more.png 3 and 4), M5: the item, who asks, Yes and No with a live
 * count, what the pot pays and who chipped in. When it closes it becomes one line. It lives in the group chat; until
 * the chat arrives (M6a) the Chat tab shows it above the other vote.
 */
export function SpendCard({ groupId }: { groupId: string }) {
  const { api, device } = useAppServices();
  const { view, run } = useShop(groupId);
  const [chipping, setChipping] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const t = messages.shop;
  const v = view?.vote;
  if (!view || !v || v.state === 'cancelled') return null;
  const name = shopItem(v.item)?.name ?? '';

  if (v.state !== 'open') {
    const words = { passed: t.closedPassed, tie: t.closedTie, failed: t.closedFailed }[v.state];
    return (
      <View testID="spend-closed" style={{ alignSelf: 'center', backgroundColor: colour.grey.chip, borderRadius: radius.md, paddingHorizontal: space.lg, paddingVertical: space.sm, gap: 2 }}>
        <Text style={{ fontFamily: font.regular, fontSize: 13, color: colour.grey.text2, textAlign: 'center' }}>{fill(words, { item: name })}</Text>
        {v.state !== 'passed' && v.myChipIn > 0 ? (
          <Text testID="spend-came-back" style={{ fontFamily: font.medium, fontSize: 13, color: colour.black, textAlign: 'center' }}>
            {fill(t.cameBack, { n: v.myChipIn })}
          </Text>
        ) : null}
      </View>
    );
  }

  const act = async (action: () => ReturnType<typeof api.shopVote>) => {
    if (busy) return;
    setBusy(true);
    setProblem(null);
    device.buzz?.('medium');
    const r = await run(action);
    setBusy(false);
    if (!r.ok) setProblem(r.message);
    else if (r.view.vote?.state === 'passed') device.play?.('fanfare');
  };
  const amounts = chipInAmounts(v.stillNeeded, view.points);
  return (
    <View testID="spend-card" style={{ backgroundColor: colour.white, borderRadius: radius.lg + 4, borderWidth: 1, borderColor: colour.grey.line, padding: space.md, gap: space.md }}>
      <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'center' }}>
        <ItemTile worn={{ item: v.item, colour: v.colour }} size={62} base={view.base} look={view.look} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text testID="spend-item" style={{ fontFamily: font.bold, fontSize: 16, color: colour.black }}>
            {name}
          </Text>
          <Text testID="spend-asks" style={{ fontFamily: font.regular, fontSize: 13, color: colour.grey.text2 }}>
            {fill(t.asks, { nickname: v.askedBy, n: v.price })}
          </Text>
          <Text testID="spend-count" style={{ fontFamily: font.regular, fontSize: 12, color: colour.grey.text2 }}>
            {fill(t.votedLine, { k: v.yes + v.no, n: v.voters, time: timeLeft(v.closesAt, new Date(view.now)) })}
          </Text>
        </View>
      </View>
      <PotLines v={v} />
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <Ballot testID="spend-yes" label={fill(t.yes, { n: v.yes })} on={v.myVote === true} primary disabled={busy || !v.canVote || v.myVote !== null} onPress={() => void act(() => api.shopVote(groupId, v.id, true))} />
        <Ballot testID="spend-no" label={fill(t.no, { n: v.no })} on={v.myVote === false} disabled={busy || !v.canVote || v.myVote !== null} onPress={() => void act(() => api.shopVote(groupId, v.id, false))} />
        {amounts.length > 0 ? <Ballot testID="spend-chip" label={t.chipIn} disabled={busy} onPress={() => setChipping(true)} /> : null}
      </View>
      {problem ? <Notice testID="spend-problem" text={problem} /> : null}
      <ChipInSheet
        visible={chipping}
        item={name}
        needed={v.stillNeeded}
        amounts={amounts}
        onClose={() => setChipping(false)}
        onChip={(points) => {
          setChipping(false);
          void act(() => api.shopChipIn(groupId, v.id, points));
        }}
      />
    </View>
  );
}

function PotLines({ v }: { v: SpendVote }) {
  const t = messages.shop;
  const list = v.chipIns.map((c) => `${c.nickname} ${c.points}`).join(' · ');
  return (
    <View style={{ gap: 2 }}>
      <Text testID="spend-pot" style={{ fontFamily: font.medium, fontSize: 13, color: colour.black }}>
        {fill(t.potPays, { n: v.potPays })}
      </Text>
      {list ? (
        <Text testID="spend-chips" style={{ fontFamily: font.regular, fontSize: 13, color: colour.grey.text2 }}>
          {fill(t.chipInsLine, { list })}
        </Text>
      ) : null}
    </View>
  );
}

function Ballot({ label, primary, on, disabled, onPress, testID }: { label: string; primary?: boolean; on?: boolean; disabled?: boolean; onPress: () => void; testID: string }) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ selected: Boolean(on), disabled: Boolean(disabled) }}
      disabled={disabled}
      onPress={onPress}
      style={{ flex: 1, alignItems: 'center', paddingVertical: 12, borderRadius: radius.md, backgroundColor: primary ? colour.black : colour.white, borderWidth: on ? 2 : 1, borderColor: on ? colour.lime : primary ? colour.black : colour.grey.border, opacity: disabled && !on ? 0.55 : 1 }}
    >
      <Text style={{ fontFamily: font.semibold, fontSize: 14, color: primary ? colour.white : colour.black }}>{label}</Text>
    </Pressable>
  );
}

/** A small decision sheet: a few amounts up to what is still needed, Chip in and Cancel. */
function ChipInSheet({ visible, item, needed, amounts, onClose, onChip }: { visible: boolean; item: string; needed: number; amounts: number[]; onClose: () => void; onChip: (points: number) => void }) {
  const [picked, setPicked] = useState<number | null>(null);
  const t = messages.shop;
  const chosen = picked !== null && amounts.includes(picked) ? picked : (amounts[0] ?? 0);
  return (
    <Sheet visible={visible} title={fill(t.chipTitle, { item })} body={fill(t.chipBody, { n: needed })} onDismiss={onClose} testID="chip-sheet">
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        {amounts.map((a) => (
          <Pressable key={a} testID={`chip-${a}`} accessibilityRole="button" accessibilityState={{ selected: a === chosen }} onPress={() => setPicked(a)} style={{ flex: 1, alignItems: 'center', paddingVertical: 12, borderRadius: radius.md, borderWidth: 2, borderColor: a === chosen ? colour.black : colour.grey.line }}>
            <Text style={{ fontFamily: font.bold, fontSize: 16, color: colour.black }}>{a}</Text>
          </Pressable>
        ))}
      </View>
      <Button testID="chip-confirm" label={t.chipIn} disabled={chosen === 0} onPress={() => onChip(chosen)} />
      <Button testID="chip-cancel" label={t.cancel} kind="secondary" onPress={onClose} />
    </Sheet>
  );
}
