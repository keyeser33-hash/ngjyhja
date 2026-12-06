import { etiketaEButonitSot } from '../src/bota/logjika';

describe('Sot button label', () => {
  test('plain label when nothing waits or the number is odd', () => {
    expect(etiketaEButonitSot(0)).toBe('Hap Sot');
    expect(etiketaEButonitSot(-3)).toBe('Hap Sot');
    expect(etiketaEButonitSot(NaN)).toBe('Hap Sot');
  });
  test('says how many ideas wait', () => {
    expect(etiketaEButonitSot(1)).toBe('Sot, 1 ide të pret');
    expect(etiketaEButonitSot(2)).toBe('Sot, 2 ide të presin');
  });
});
