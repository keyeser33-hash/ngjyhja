// Jest for the Expo SDK 58 project. The preset comes from jest-expo (installed version 58.0.16).
// `jest-expo/universal` runs each test under the ios, android, web and node presets, as the jest-expo README recommends.
// Every run uses the owner's time zone, so the tests about local days, weeks, months and clock changes (rule 24) really test local
// time: on a machine in UTC they would pass even with UTC code. Set here, in the parent process, so every worker inherits it.
process.env.TZ = 'Europe/Tirane';

module.exports = {
  preset: 'jest-expo/universal',
  // The first test of a screen file also loads the screen. On a loaded machine that alone passes the usual 5 seconds, and a right test then fails.
  testTimeout: 30_000,
  testMatch: ['<rootDir>/__tests__/**/*.test.ts', '<rootDir>/__tests__/**/*.test.tsx'],
};
