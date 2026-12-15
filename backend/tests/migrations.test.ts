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
      const sql = readFileSync(resolve(migrationsDir, f), 'utf8').replace(/--.*$/gm, '');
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
