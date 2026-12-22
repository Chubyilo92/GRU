import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { migrationFiles, migrationsDir } from './harness';

describe('migrations are additive (ARCHITECTURE-RULES 5)', () => {
  const files = migrationFiles();

  it('there is at least the foundations migration, named with a timestamp and in order', () => {
    expect(files.length).toBeGreaterThan(0);
    for (const f of files) expect(f).toMatch(/^\d{14}_[a-z0-9_]+\.sql$/);
    expect([...files].sort()).toEqual(files);
  });

  it('none removes or renames anything', () => {
    const forbidden = /(?:^|;)\s*truncate\b|\b(drop\s+(table|column|schema|type|policy|function|index)|rename\s+(to|column)|alter\s+table[^;]*\bdrop\b)/i;
    for (const f of files) {
      let sql = readFileSync(resolve(migrationsDir, f), 'utf8').replace(/--.*$/gm, '');
      // The one allowed exception (ARCHITECTURE-RULES 5): widening a check, that is dropping a check constraint and
      // adding it back under the same name in the same migration. It removes nothing and lets more values in.
      for (const m of [...sql.matchAll(/alter\s+table\s+(public\.\w+)\s+drop\s+constraint\s+(?:if\s+exists\s+)?(\w+_check)\s*;/gi)]) {
        const readded = new RegExp(`alter\\s+table\\s+${m[1]!.replace('.', '\\.')}\\s+add\\s+constraint\\s+${m[2]}\\s+check\\b`, 'i');
        if (readded.test(sql)) sql = sql.replace(m[0], '');
      }
      // And widening a uniqueness key: a unique constraint dropped while a wider unique one (more columns) is added to
      // the same table in the same migration (decided 22 Dec, one brain quiz per brain job).
      for (const m of [...sql.matchAll(/alter\s+table\s+(public\.\w+)\s+drop\s+constraint\s+(?:if\s+exists\s+)?(\w+_key)\s*;/gi)]) {
        const wider = new RegExp(`alter\\s+table\\s+${m[1]!.replace('.', '\\.')}\\s+add\\s+constraint\\s+${m[2]!.replace(/_key$/, '')}_\\w+_key\\s+unique\\b`, 'i');
        if (wider.test(sql)) sql = sql.replace(m[0], '');
      }
      expect(sql, `${f} must not drop or rename anything`).not.toMatch(forbidden);
    }
  });

  it('every table a migration creates also switches on row-level security', () => {
    for (const f of files) {
      const sql = readFileSync(resolve(migrationsDir, f), 'utf8').replace(/--.*$/gm, '');
      const created = [...sql.matchAll(/create\s+table\s+(?:if\s+not\s+exists\s+)?public\.(\w+)/gi)].map((m) => m[1]);
      for (const table of created) {
        expect(sql, `${f}: ${table} needs row-level security`).toMatch(new RegExp(`alter\\s+table\\s+public\\.${table}\\s+enable\\s+row\\s+level\\s+security`, 'i'));
      }
    }
  });
});
