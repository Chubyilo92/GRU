// Proves the boundary check (dependency-cruiser) really fails on bad imports: for each case a deliberately bad file is
// planted, the check must report the named rule, and the file is removed again. Exit code 1 if any case is not caught.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const bin = resolve(root, 'node_modules/.bin/depcruise');

function cruise() {
  const run = spawnSync(bin, ['--config', '.dependency-cruiser.cjs', '--output-type', 'json', 'apps', 'packages', 'backend'], {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  const report = JSON.parse(run.stdout);
  const rules = new Set();
  for (const module of report.modules) for (const v of module.rules ?? []) rules.add(v.rule.name);
  for (const v of report.summary.violations ?? []) rules.add(v.rule.name);
  return rules;
}

const cases = [
  {
    name: 'core imports ui (upward)',
    expect: 'core-is-pure',
    files: { 'packages/core/src/__bad_import__.ts': "import { Logo } from '../../ui/src/index';\nexport const bad = Logo;\n" },
  },
  {
    name: 'core imports ui by package name',
    expect: 'core-is-pure',
    files: { 'packages/core/src/__bad_alias__.ts': "import { Logo } from '@grumani/ui';\nexport const bad = Logo;\n" },
  },
  {
    name: 'adapters import a journey',
    expect: 'adapters-import-config-only',
    files: { 'packages/adapters/src/__bad_journey__.ts': "export { grumaniRuleset } from '../../core/src/domain/grumani';\n" },
  },
  {
    name: 'engine imports the grumani journey',
    expect: 'engine-never-imports-a-journey',
    files: { 'packages/core/src/domain/engine/__bad_engine__.ts': "export { grumaniRuleset } from '../grumani';\n" },
  },
  {
    name: 'a screen reaches inside a feature (sealed folder)',
    expect: 'features-are-sealed',
    files: { 'apps/mobile/src/shell/__bad_deep__.ts': "export { StarterScreen } from '../features/starter/StarterScreen';\n" },
  },
  {
    name: 'two features import each other',
    expect: 'features-never-import-each-other',
    files: {
      'apps/mobile/src/features/zz-one/index.ts': "export { two } from '../zz-two';\nexport const one = 1;\n",
      'apps/mobile/src/features/zz-two/index.ts': 'export const two = 2;\n',
    },
  },
  {
    name: 'the room imports a journey feature',
    expect: 'room-knows-no-journey',
    files: {
      'apps/mobile/src/features/room/__bad_journey__.ts': "export { g } from '../grumani-care';\n",
      'apps/mobile/src/features/grumani-care/index.ts': 'export const g = 1;\n',
    },
  },
  {
    name: 'the room reads care data',
    expect: 'room-reads-no-care-data',
    files: { 'apps/mobile/src/features/room/__bad_care__.ts': "export { useCare } from '../../shared/care';\n" },
  },
  {
    name: 'the room reads the care view type',
    expect: 'room-reads-no-care-data',
    files: { 'apps/mobile/src/features/room/__bad_view__.ts': "import type { CareView } from '@grumani/api';\nexport type Bad = CareView;\n" },
  },
  {
    name: 'a feature calls a vendor SDK directly',
    expect: 'no-vendor-sdk-outside-the-wiring',
    files: { 'apps/mobile/src/features/starter/__bad_vendor__.ts': "import * as Sentry from '@sentry/react-native';\nexport const bad = Sentry;\n" },
  },
  {
    name: 'a feature imports the shell',
    expect: 'features-never-import-the-shell',
    files: { 'apps/mobile/src/features/starter/__bad_shell__.ts': "export { screens } from '../../shell/screens';\n" },
  },
  {
    name: 'web imports mobile',
    expect: 'web-and-mobile-never-import-each-other',
    files: { 'apps/web/src/__bad_web__.ts': "export { screens } from '../../mobile/src/shell/screens';\n" },
  },
];

const baseline = cruise();
if (baseline.size > 0) {
  console.error(`FAIL: the clean tree already has violations: ${[...baseline].join(', ')}`);
  process.exit(1);
}

let failed = 0;
for (const c of cases) {
  const planted = Object.keys(c.files);
  // Folders this case has to make. Only those are removed afterwards, never a folder that was already there
  // (until M4a this cleared apps/web/src and any real feature folder with a planted name).
  const made = [];
  try {
    for (const [file, text] of Object.entries(c.files)) {
      for (let dir = dirname(resolve(root, file)); !existsSync(dir); dir = dirname(dir)) made.push(dir);
      mkdirSync(dirname(resolve(root, file)), { recursive: true });
      writeFileSync(resolve(root, file), text);
    }
    const rules = cruise();
    if (rules.has(c.expect)) console.log(`ok   ${c.name} -> ${c.expect}`);
    else {
      failed += 1;
      console.error(`FAIL ${c.name}: expected rule "${c.expect}", got [${[...rules].join(', ') || 'nothing'}]`);
    }
  } finally {
    for (const file of planted) rmSync(resolve(root, file), { force: true });
    for (const dir of made) rmSync(dir, { recursive: true, force: true });
  }
}

if (failed > 0) {
  console.error(`${failed} boundary case(s) were NOT caught.`);
  process.exit(1);
}
console.log('Boundary self-test passed: every deliberate bad import was caught.');
