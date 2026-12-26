/** React Native tests (*.test.tsx) run here under jest-expo. Pure TypeScript tests run under vitest (vitest.config.ts). */
module.exports = {
  preset: 'jest-expo',
  rootDir: '.',
  testMatch: ['<rootDir>/apps/mobile/**/*.test.tsx', '<rootDir>/packages/ui/**/*.test.tsx'],
  testPathIgnorePatterns: ['/node_modules/'],
  // The first test of a file loads the whole drawing engine; on GitHub's 2-core runner that can pass 5 seconds.
  testTimeout: 20_000,
  // react-native-skia draws natively; tests use a stand-in (the drawing is proven by the golden tests).
  moduleNameMapper: {
    '^@shopify/react-native-skia$': '<rootDir>/apps/mobile/jest/skiaStandIn.tsx',
    // The drawing thread and the touch layer are native too.
    '^react-native-reanimated$': '<rootDir>/apps/mobile/jest/movementStandIn.tsx',
    '^react-native-gesture-handler$': '<rootDir>/apps/mobile/jest/touchStandIn.tsx',
  },
  transformIgnorePatterns: [
    '/node_modules/(?!((jest-)?react-native|@react-native(-community)?|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@sentry/react-native|native-base|react-native-svg))',
  ],
};
