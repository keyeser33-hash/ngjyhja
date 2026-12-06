import { duhetDridhur } from '../src/lexuesi/logjika';

describe('dridhja e kapjes', () => {
  test('on when the preference is on', () => expect(duhetDridhur(true)).toBe(true));
  test('off only when the preference is explicitly off', () => expect(duhetDridhur(false)).toBe(false));
  test('unread or failed read counts as on', () => expect(duhetDridhur(null)).toBe(true));
});
