import { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { drawBase } from '@grumani/config';
import type { CareView } from '@grumani/api';
import { SamCanvas } from '@grumani/avatar/skia';
import { Button, colour, font, radius, SectionLabel, space } from '@grumani/ui';
import { useMe } from '../../shared/me';
import { useAppServices } from '../../shared/services';

/**
 * M4a test screen (development and preview builds only, Me > "Care test"): the seeded test group, played against the
 * real server rules. It shows Sam's day, today's jobs with names, the needs and what Sam says, and it can move the
 * test group's own clock to 7am, 9pm or the next 4:00am, so a day, a neglect and a recovery take seconds.
 * A full page, so it has ‹ back top left (02 section 8b). The real Home and the mini-games are M4b.
 */
const JOB_WORDS: Record<CareView['jobs'][number]['kind'], string> = {
  meal: 'Meal',
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  dinner: 'Dinner',
  shower: 'Shower',
  morning_shower: 'Morning shower',
  night_shower: 'Night shower',
  brain: 'Brain',
  gym: 'Gym',
  tidy: 'Tidy',
  brain_2: 'Brain 2',
  gym_2: 'Gym 2',
  tidy_2: 'Tidy 2',
};
const PHASE_WORDS: Record<CareView['day']['phase'], string> = {
  early: 'Before 7am: jobs not open yet',
  jobs: '7am to 9pm: do your own job',
  rescue: 'After 9pm: anyone can rescue',
};
const OUTCOME_WORDS: Record<NonNullable<CareView['lastClose']>['outcome'], string> = {
  full: 'All jobs done',
  so_close: 'So close',
  slipped: 'Slipped back',
  nothing: 'Nothing done',
  warning: 'One more and he slips',
  frozen: 'Everyone away: nothing changed',
};
const NEED_WORDS: [keyof CareView['needs'], string][] = [
  ['hunger', 'Hunger'],
  ['hygiene', 'Hygiene'],
  ['brain', 'Brain'],
  ['fitness', 'Fitness'],
  ['tidy', 'Room'],
];

/** The group's wall-clock time, in the group's own time zone ("Thu 21:00"). */
function groupTime(view: CareView): string {
  try {
    return new Intl.DateTimeFormat('en-GB', { timeZone: view.timezone, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(view.now));
  } catch {
    return view.now;
  }
}

export function CareTestScreen({ onBack }: { onBack: () => void }) {
  const { api, device } = useAppServices();
  const { refresh } = useMe();
  const [view, setView] = useState<CareView | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const { height: screenH } = useWindowDimensions();

  /** One press at a time; whatever the server answers is what the screen shows. */
  const run = useCallback(
    async (name: string, action: () => Promise<CareView>) => {
      if (busy) return;
      setBusy(name);
      setProblem(null);
      try {
        setView(await action());
      } catch (e) {
        setProblem(e instanceof Error && e.message ? e.message : "Something went wrong. That's on us.");
      } finally {
        setBusy(null);
      }
    },
    [busy],
  );

  const id = view?.groupId ?? '';
  const samHeight = Math.round(Math.min(320, screenH * 0.36));

  return (
    <View testID="care-test" style={{ flex: 1, backgroundColor: colour.white }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.lg, paddingTop: space.md, paddingBottom: space.sm }}>
        <Pressable testID="care-test-back" accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} hitSlop={12} style={{ paddingRight: space.md }}>
          <Text style={{ fontFamily: font.regular, fontSize: 30, lineHeight: 32, color: colour.black }}>‹</Text>
        </Pressable>
        <Text style={{ fontFamily: font.semibold, fontSize: 17, color: colour.black }}>Care test</Text>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: space.xl, paddingBottom: space.xxl, gap: space.md }}>
        {problem ? (
          <Text testID="care-test-problem" style={{ fontFamily: font.regular, fontSize: 14, color: colour.black, backgroundColor: colour.grey.bg, borderRadius: radius.lg, padding: space.md }}>
            {problem}
          </Text>
        ) : null}

        {!view ? (
          <View style={{ gap: space.md, paddingTop: space.lg }}>
            <Text style={{ fontFamily: font.regular, fontSize: 15, color: colour.grey.text2 }}>
              A test group of five (you, Sara, Mark, Jon and Luke) with Sam at rock bottom. Its clock can be skipped, so you can play whole days in seconds. It also shows in your Grumanis as "Test group".
            </Text>
            <Button testID="care-test-seed" label="Open the test group" busy={busy === 'seed'} onPress={() =>
                void run('seed', async () => {
                  const made = await api.devSeed(device.timezone());
                  // The test group is one of this person's Grumanis from now on: show it in Me and on Home.
                  void refresh();
                  return made;
                })
              } />
            <Button testID="care-test-seed-12" label="Open a test group of 12" kind="secondary" busy={busy === 'seed12'} onPress={() =>
                void run('seed12', async () => {
                  // Twelve people, one game each: shows the repeated games (Gym 2, Tidy 2, Brain 2, a third shower).
                  const made = await api.devSeed(device.timezone(), 12);
                  void refresh();
                  return made;
                })
              } />
          </View>
        ) : (
          <>
            <View style={{ alignItems: 'center', backgroundColor: colour.grey.bg, borderRadius: radius.lg, paddingVertical: space.md }}>
              <SamCanvas
                testID="care-test-sam"
                state={{
                  base: drawBase(view.look.base),
                  day: view.sam.day,
                  id: 'care',
                  look: { style: view.look.style, hcol: view.look.hcol, tone: view.look.tone, ecol: view.look.ecol, top: view.look.top, bottom: view.look.bottom, shoes: view.look.shoes, ey: view.look.ey, br: view.look.br, no: view.look.no, mo: view.look.mo },
                  wearing: { hat: view.look.hat, accs: view.look.acc === 'None' ? [] : [view.look.acc] },
                }}
                height={samHeight}
                fallback={<Text style={{ fontFamily: font.regular, color: colour.grey.text2, padding: space.xl }}>Sam could not be drawn on this phone.</Text>}
              />
            </View>

            <View style={{ gap: space.xs }}>
              <Text testID="care-test-sam-day" style={{ fontFamily: font.bold, fontSize: 26, color: colour.black }}>
                Day {view.sam.day} of 30
              </Text>
              <Text testID="care-test-clock" style={{ fontFamily: font.regular, fontSize: 14, color: colour.grey.text2 }}>
                {view.name} · calendar day {view.day.number + 1} · {groupTime(view)}
              </Text>
              <Text testID="care-test-phase" style={{ fontFamily: font.regular, fontSize: 14, color: colour.grey.text2 }}>
                {PHASE_WORDS[view.day.phase]}
              </Text>
              <Text style={{ fontFamily: font.regular, fontSize: 14, color: colour.grey.text2 }}>
                {view.sam.flies} flies · {view.sam.smellLines} smell lines · group streak {view.sam.groupStreak} · your streak {view.me.streak}
                {view.sam.goalWarning ? ' · One more and he slips' : ''}
              </Text>
              {view.sam.tomorrow ? (
                <Text style={{ fontFamily: font.regular, fontSize: 14, color: colour.grey.text2 }}>Tomorrow, if all jobs are done: {view.sam.tomorrow}</Text>
              ) : null}
              {view.lastClose ? (
                <Text testID="care-test-last" style={{ fontFamily: font.regular, fontSize: 14, color: colour.grey.text2 }}>
                  Last night: {OUTCOME_WORDS[view.lastClose.outcome]} ({view.lastClose.jobsDone} of {view.lastClose.jobsTotal}), day {view.lastClose.samDayBefore} to day {view.lastClose.samDayAfter}
                </Text>
              ) : null}
            </View>

            <View style={{ backgroundColor: colour.grey.bg, borderRadius: radius.lg, padding: space.md, gap: space.xs }}>
              <Text testID="care-test-mood" style={{ fontFamily: font.semibold, fontSize: 13, color: colour.grey.text2 }}>
                {view.mood.toLocaleUpperCase()}
              </Text>
              <Text testID="care-test-line" style={{ fontFamily: font.regular, fontSize: 16, color: colour.black }}>
                {view.line}
              </Text>
            </View>

            <SectionLabel label={`Today's jobs · ${view.jobsDone} of ${view.jobsTotal} done`} />
            {view.jobs.length === 0 ? <Text style={{ fontFamily: font.regular, fontSize: 15, color: colour.grey.text2 }}>Nobody is on the rota today. Sam is asleep.</Text> : null}
            {view.jobs.map((job) => (
              <View key={job.kind} testID={`care-test-row-${job.kind}`} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.sm, borderBottomWidth: 1, borderBottomColor: colour.grey.line }}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={{ fontFamily: font.semibold, fontSize: 16, color: colour.black }}>
                    {JOB_WORDS[job.kind]} · {job.nickname ?? 'Nobody'}
                    {job.isMine ? ' (you)' : ''}
                  </Text>
                  <Text testID={`care-test-state-${job.kind}`} style={{ fontFamily: font.regular, fontSize: 13, color: colour.grey.text2 }}>
                    {job.state === 'done' ? 'Done' : job.state === 'rescued' ? `Rescued by ${job.doneBy ?? 'someone'}` : job.state === 'missed' ? 'Missed' : 'Not done'}
                  </Text>
                </View>
                {job.canDo ? (
                  <View style={{ width: 120 }}>
                    <Button testID={`care-test-job-${job.kind}`} label={job.as === 'rescued' ? 'Rescue' : 'Do it'} busy={busy === job.kind} onPress={() => void run(job.kind, () => api.doJob(id, job.kind))} />
                  </View>
                ) : null}
              </View>
            ))}

            <Button
              testID="care-test-caress"
              kind="secondary"
              label={view.caress.doneByMe ? 'Caressed today' : view.caress.isMyTask ? 'Caress (your task today)' : 'Caress'}
              disabled={view.caress.doneByMe}
              busy={busy === 'caress'}
              onPress={() => void run('caress', () => api.caress(id))}
            />

            <SectionLabel label="Needs" />
            <Text testID="care-test-needs" style={{ fontFamily: font.regular, fontSize: 14, color: colour.grey.text2 }}>
              {NEED_WORDS.map(([key, word]) => `${word} ${Math.round(view.needs[key] * 100)}%`).join(' · ')}
            </Text>

            <SectionLabel label="Test tools" />
            <Button testID="care-test-others" kind="secondary" label="The others do their jobs" busy={busy === 'others'} onPress={() => void run('others', () => api.devOthers(id))} />
            <Button testID="care-test-talk" kind="secondary" label="The others talk in the chat" busy={busy === 'talk'} onPress={() => void run('talk', () => api.devTalk(id))} />
            <Button testID="care-test-skip-jobs" kind="secondary" label="Skip to 7am" busy={busy === 'jobs'} onPress={() => void run('jobs', () => api.devSkip(id, 'jobs'))} />
            <Button testID="care-test-skip-rescue" kind="secondary" label="Skip to 9pm" busy={busy === 'rescue'} onPress={() => void run('rescue', () => api.devSkip(id, 'rescue'))} />
            <Button testID="care-test-skip-next" label="Next day (4am)" busy={busy === 'next'} onPress={() => void run('next', () => api.devSkip(id, 'next_day'))} />
            {/* M5: day 10 with the shop open, and 1,000 points each for you and the pot, to try it with. */}
            <Button testID="care-test-shop" kind="secondary" label="Open the shop (+1,000 points)" busy={busy === 'shop'} onPress={() => void run('shop', () => api.devShop(id))} />
          </>
        )}
      </ScrollView>
    </View>
  );
}
