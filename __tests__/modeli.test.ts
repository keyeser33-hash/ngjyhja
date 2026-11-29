/// <reference types="jest" />
import { HAPAT_E_RIKUJTIMIT } from '../src/kontrata/modeli';

describe('HAPAT_E_RIKUJTIMIT', () => {
  it('ka pikat 1, 7, 30, 90 ditë', () => {
    expect([...HAPAT_E_RIKUJTIMIT]).toEqual([1, 7, 30, 90]);
  });

  it('rritet pa përsëritje', () => {
    const h = [...HAPAT_E_RIKUJTIMIT];
    for (let i = 1; i < h.length; i++) {
      expect(h[i]).toBeGreaterThan(h[i - 1]);
    }
  });
});
