/** React Native tests (*.test.tsx) run here under jest-expo. Pure TypeScript tests run under vitest (vitest.config.ts). */
module.exports = {
  preset: 'jest-expo',
  rootDir: '.',
  testMatch: ['<rootDir>/apps/mobile/**/*.test.tsx', '<rootDir>/packages/ui/**/*.test.tsx'],
  testPathIgnorePatterns: ['/node_modules/'],
  transformIgnorePatterns: [
    '/node_modules/(?!((jest-)?react-native|@react-native(-community)?|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@sentry/react-native|native-base|react-native-svg))',
  ],
};
