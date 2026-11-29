// Jest for the Expo SDK 58 project. The preset comes from jest-expo (installed version 58.0.16).
// `jest-expo/universal` runs each test under the ios, android, web and node presets, as the jest-expo README recommends.
module.exports = {
  preset: 'jest-expo/universal',
  testMatch: ['<rootDir>/__tests__/**/*.test.ts', '<rootDir>/__tests__/**/*.test.tsx'],
};
