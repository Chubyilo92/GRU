import { fill, samLines } from '@grumani/config';
import { pronouns } from '@grumani/core';
import type { CareView } from '@grumani/api';

/** A fresh line from his mood's pool (GRUMANI 8: about 20 per mood, never the same twice in a row). */
export function freshLine(view: CareView, last: string): string {
  const pool = (samLines.moods[view.mood] ?? []).filter((l) => l !== last && !l.includes('{who}'));
  const p = pronouns(view.base);
  const line = pool[Math.floor(Math.random() * pool.length)] ?? last;
  return fill(line, { name: view.name, ...p });
}

/** What he says to the person who just did a job (GRUMANI 8, owner 30 Dec): about that job, never the same twice in a row. */
export function thanksLine(need: keyof typeof samLines.thanks, last: string): string {
  const pool = samLines.thanks[need].filter((l) => l !== last);
  return pool[Math.floor(Math.random() * pool.length)] ?? last;
}
