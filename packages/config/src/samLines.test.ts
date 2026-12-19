import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { samLines } from './samLines';

describe("Sam's lines", () => {
  it('the lines in the app and on the server are the ones in content/sam-lines.json', () => {
    const json = JSON.parse(readFileSync(resolve(__dirname, '../../../content/sam-lines.json'), 'utf8')) as { moods: unknown; blame: unknown; ghosted: unknown };
    expect({ moods: samLines.moods, blame: samLines.blame, ghosted: samLines.ghosted }).toEqual({ moods: json.moods, blame: json.blame, ghosted: json.ghosted });
  });
});
