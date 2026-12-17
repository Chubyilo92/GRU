import { describe, expect, it } from 'vitest';
import { endpoints } from '@grumani/api';
import { PATHS } from './api';

describe("the web page's light client uses the shared endpoint table", () => {
  it('every path and method matches packages/api', () => {
    for (const [name, [method, path]] of Object.entries(PATHS)) {
      const e = endpoints[name as keyof typeof endpoints];
      expect(e, name).toBeDefined();
      expect([e.method, e.path]).toEqual([method, path]);
    }
  });
});
