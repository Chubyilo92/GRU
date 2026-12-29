/**
 * Boundary check (docs/ARCHITECTURE-RULES.md sections 1, 2, 8 and 8b).
 * CI fails on any upward, sideways or sealed-folder import.
 *
 * Layers (a layer may import only from layers below it):
 *   apps/mobile, apps/web  ->  features / shell
 *   features               ->  packages/core, packages/adapters, shared packages, src/shared
 *   packages/core          ->  packages/config only (pure rules)
 *   packages/adapters      ->  packages/config only (vendor SDKs are injected, never imported)
 *   shared packages (avatar, ui, api) -> packages/config (and each other)
 *   packages/config        ->  nothing
 */
// Dependency-cruiser matches npm packages by their resolved path, so these patterns start with node_modules/.
const VENDORS = 'node_modules/(@sentry/|posthog-|react-native-purchases|@supabase/|expo-notifications|@revenuecat/)';
const UI_LIBRARIES = 'node_modules/(react|react-native|expo|expo-[^/]+|@expo/[^/]+|@expo-google-fonts/[^/]+)(/|$)';

/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'config-imports-nothing',
      comment: 'packages/config holds numbers only.',
      severity: 'error',
      from: { path: '^packages/config/' },
      to: { path: '^(apps/|backend/|packages/(core|adapters|avatar|ui|api)/)' },
    },
    {
      name: 'core-is-pure',
      comment: 'packages/core (the rules) imports only config. No UI, adapters, network or apps.',
      severity: 'error',
      from: { path: '^packages/core/' },
      to: { path: '^(apps/|backend/|packages/(adapters|avatar|ui|api)/)' },
    },
    {
      name: 'core-has-no-ui-or-vendor-libraries',
      severity: 'error',
      from: { path: '^packages/core/' },
      to: { dependencyTypes: ['npm', 'npm-dev', 'npm-peer', 'npm-optional'], path: UI_LIBRARIES + '|' + VENDORS },
    },
    {
      name: 'adapters-import-config-only',
      comment: 'Adapters wrap outside services; they never reach into rules, UI or apps.',
      severity: 'error',
      from: { path: '^packages/adapters/' },
      to: { path: '^(apps/|backend/|packages/(core|avatar|ui|api)/)' },
    },
    {
      name: 'shared-packages-stay-shared',
      comment: 'avatar, ui and api know no feature, rule, adapter or app.',
      severity: 'error',
      from: { path: '^packages/(avatar|ui|api)/' },
      to: { path: '^(apps/|backend/|packages/(core|adapters)/)' },
    },
    {
      name: 'shared-never-imports-a-journey',
      comment: 'ARCHITECTURE-RULES 8.5: shared never imports grumani or youmani code.',
      severity: 'error',
      from: { path: '^packages/(config|avatar|ui|api|adapters)/' },
      to: { path: '(^|/)(grumani|youmani)[-/]' },
    },
    {
      name: 'engine-never-imports-a-journey',
      comment: 'ARCHITECTURE-RULES 8.2: domain/engine takes numbers from a ruleset, never from a journey folder.',
      severity: 'error',
      from: { path: '^packages/core/src/domain/engine/' },
      to: { path: '^packages/core/src/domain/(grumani|youmani)/' },
    },
    {
      name: 'grumani-domain-and-youmani-domain-never-meet',
      severity: 'error',
      from: { path: '^packages/core/src/domain/grumani/' },
      to: { path: '^packages/core/src/domain/youmani/' },
    },
    {
      name: 'youmani-domain-and-grumani-domain-never-meet',
      severity: 'error',
      from: { path: '^packages/core/src/domain/youmani/' },
      to: { path: '^packages/core/src/domain/grumani/' },
    },
    {
      name: 'web-and-mobile-never-import-each-other',
      severity: 'error',
      from: { path: '^apps/web/' },
      to: { path: '^apps/mobile/' },
    },
    {
      name: 'mobile-never-imports-web',
      severity: 'error',
      from: { path: '^apps/mobile/' },
      to: { path: '^apps/web/' },
    },
    {
      name: 'features-are-sealed',
      comment: 'ARCHITECTURE-RULES 2: from outside a feature folder, only its index.ts may be imported.',
      severity: 'error',
      from: { pathNot: '^apps/mobile/src/features/' },
      to: {
        path: '^apps/mobile/src/features/[^/]+/.+',
        pathNot: '^apps/mobile/src/features/[^/]+/index\\.tsx?$',
      },
    },
    {
      name: 'features-never-import-each-other',
      comment: 'ARCHITECTURE-RULES 2: features talk through shared types, the database or domain events.',
      severity: 'error',
      from: { path: '^apps/mobile/src/features/([^/]+)/' },
      to: { path: '^apps/mobile/src/features/([^/]+)/', pathNot: '^apps/mobile/src/features/$1/' },
    },
    {
      name: 'features-never-import-the-shell',
      comment: 'Layers only point down: the shell wires features, not the other way round.',
      severity: 'error',
      from: { path: '^apps/mobile/src/features/' },
      to: { path: '^apps/mobile/(src/shell/|App\\.tsx|index\\.ts)' },
    },
    {
      name: 'room-knows-no-journey',
      comment: 'ARCHITECTURE-RULES 8b: the room reads occupants, never grumani-* or youmani-* folders.',
      severity: 'error',
      from: { path: '^apps/mobile/src/features/room/' },
      to: { path: '^apps/mobile/src/features/(grumani|youmani)-' },
    },
    {
      name: 'room-reads-no-care-data',
      comment: 'ARCHITECTURE-RULES 8b.2: the room reads occupants through the public card only, never care, chat, shop or group data.',
      severity: 'error',
      from: { path: '^apps/mobile/src/features/room/', pathNot: '\\.test\\.tsx?$' },
      to: { path: '^(apps/mobile/src/shared/(care|careFake|chats|chatFake|shop|shopFake|shopNews|nextStep|waiting|switcher|me|samNow|notify)\\.tsx?$|packages/api/)' },
    },
    {
      name: 'no-vendor-sdk-outside-the-wiring',
      comment: 'A screen never calls a vendor SDK; only apps/mobile/src/shell/vendors wires real SDKs into adapters.',
      severity: 'error',
      from: { path: '^(apps/mobile/src/(features|shared)/|apps/web/|packages/(core|ui|avatar|api|config)/)' },
      to: { dependencyTypes: ['npm', 'npm-dev', 'npm-peer', 'npm-optional'], path: VENDORS },
    },
    {
      name: 'no-circular',
      severity: 'error',
      from: {},
      to: { circular: true },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    exclude: { path: '^(apps|packages|backend)/.*/(dist|\\.expo|coverage)/' },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'tsconfig.json' },
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'require', 'node', 'default'],
      mainFields: ['main', 'types'],
    },
    reporterOptions: { text: { highlightFocused: true } },
  },
};
