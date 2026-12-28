import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Image } from 'expo-image';
import { config, messages } from '@grumani/config';
import { systemClock } from '@grumani/core';
import { Button, colour, font, radius, Sheet, space } from '@grumani/ui';
import { LineIcon } from '../../shared/icons';
import { useAppServices } from '../../shared/services';

export interface Gif {
  id: string;
  preview: string;
}

/**
 * GIF search over Klipy (Doc 2 section 5; Grumani-chat-m6a.png 2 and 6): an information sheet with × top right. An
 * empty search shows what is trending; tapping a GIF sends it. Klipy's mark sits inside the sheet only, and the field
 * reads "Search KLIPY" (its own rule). When GIFs cannot be loaded the sheet says so and the chat carries on.
 */
/** The trending list this phone was last shown, kept a few minutes (config.chat.gifTrendingKeepSeconds). */
let trending: { at: number; gifs: Gif[] } | null = null;
/** Only for tests. */
export function forgetGifs(): void {
  trending = null;
}

export function GifSheet({ visible, onClose, onPick }: { visible: boolean; onClose: () => void; onPick: (gif: Gif) => void }) {
  const { api } = useAppServices();
  const t = messages.chat;
  const [q, setQ] = useState('');
  const [gifs, setGifs] = useState<Gif[] | null>(null);
  const [down, setDown] = useState(false);
  const asked = useRef(0);

  const search = useCallback(
    async (text: string) => {
      const mine = ++asked.current;
      const q0 = text.trim();
      const now = systemClock.now().getTime();
      if (!q0 && trending && now - trending.at < config.chat.gifTrendingKeepSeconds * 1000) {
        setDown(false);
        setGifs(trending.gifs);
        return;
      }
      try {
        const r = await api.gifSearch(q0);
        if (!q0 && r.ok && r.gifs.length > 0) trending = { at: now, gifs: r.gifs };
        if (mine !== asked.current) return;
        setDown(!r.ok);
        setGifs(r.ok ? r.gifs : []);
      } catch {
        if (mine !== asked.current) return;
        setDown(true);
        setGifs([]);
      }
    },
    [api],
  );

  // Asked when the sheet opens and a moment after the typing stops, never on every letter.
  useEffect(() => {
    if (!visible) return undefined;
    const wait = setTimeout(() => void search(q), q ? 400 : 0);
    return () => clearTimeout(wait);
  }, [visible, q, search]);
  useEffect(() => {
    if (visible) return;
    asked.current++;
    setQ('');
    setGifs(null);
    setDown(false);
  }, [visible]);

  return (
    <Sheet visible={visible} onClose={onClose} testID="gif-sheet">
      <View style={{ marginTop: -42, paddingRight: 44 }}>
        <Text accessibilityRole="header" style={{ fontFamily: font.display, fontSize: 24, color: colour.black }}>
          {t.gifTitle}
        </Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, borderWidth: 1, borderColor: colour.grey.line, borderRadius: radius.md, paddingHorizontal: space.md }}>
        <LineIcon name="search" size={18} tint={colour.grey.text3} />
        <TextInput testID="gif-search" value={q} onChangeText={setQ} placeholder={t.gifSearch} placeholderTextColor={colour.grey.text3} maxLength={80} autoCorrect={false} returnKeyType="search" style={{ flex: 1, paddingVertical: 12, fontFamily: font.regular, fontSize: 16, color: colour.black }} />
      </View>
      <View style={{ height: 380 }}>
        {down ? (
          <View testID="gif-down" style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.sm }}>
            <Text style={{ fontFamily: font.bold, fontSize: 17, color: colour.black, textAlign: 'center' }}>{t.gifDown}</Text>
            <Text style={{ fontFamily: font.regular, fontSize: 14, color: colour.grey.text2, textAlign: 'center' }}>{t.gifDownSub}</Text>
            <View style={{ minWidth: 180, marginTop: space.sm }}>
              <Button testID="gif-try-again" label={t.tryAgain} onPress={() => void search(q)} />
            </View>
          </View>
        ) : (
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {(gifs ?? Array.from({ length: 6 }, (_x, i) => ({ id: `wait-${i}`, preview: '' }))).map((g) => (
              <Pressable key={g.id} testID={g.preview ? `gif-${g.id}` : undefined} accessibilityRole={g.preview ? 'button' : undefined} accessibilityLabel={g.preview ? 'GIF' : undefined} disabled={!g.preview} onPress={() => onPick(g)} style={{ width: '48.5%', height: 118, borderRadius: radius.md, overflow: 'hidden', backgroundColor: colour.grey.line }}>
                {g.preview ? <Image source={{ uri: g.preview }} style={{ width: '100%', height: '100%' }} contentFit="cover" /> : null}
                <GifTag />
              </Pressable>
            ))}
          </ScrollView>
        )}
      </View>
      <Text testID="gif-powered" style={{ fontFamily: font.bold, fontSize: 11, letterSpacing: 0.8, color: colour.grey.text2, textAlign: 'center' }}>
        {t.gifPowered.toUpperCase()}
      </Text>
    </Sheet>
  );
}

export function GifTag() {
  return (
    <View style={{ position: 'absolute', left: 8, bottom: 8, backgroundColor: 'rgba(17,17,17,0.6)', borderRadius: 6, paddingHorizontal: 5, paddingVertical: 1 }}>
      <Text style={{ fontFamily: font.bold, fontSize: 10, color: colour.white }}>{messages.chat.gifButton}</Text>
    </View>
  );
}

/** A GIF in the chat; "GIF unavailable" when its picture cannot be loaded (ERROR-MESSAGES 29). */
export function GifBubble({ id, preview }: { id: string; preview: string }) {
  const [gone, setGone] = useState(false);
  return (
    <View testID={`gif-message-${id}`} style={{ width: 200, height: 150, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colour.grey.line, alignItems: 'center', justifyContent: 'center' }}>
      {gone ? (
        <Text style={{ fontFamily: font.regular, fontSize: 13, color: colour.grey.text2 }}>{messages.chat.gifUnavailable}</Text>
      ) : (
        <Image source={{ uri: preview }} style={{ width: '100%', height: '100%' }} contentFit="cover" onError={() => setGone(true)} />
      )}
      {gone ? null : <GifTag />}
    </View>
  );
}
