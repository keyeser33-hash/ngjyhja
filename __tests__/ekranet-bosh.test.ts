import { BOSH_HISTORIA_E_RE, BOSH_RRUGA_E_RE, BOSH_THESARI } from '../src/ekranet/kopjaBosh';
import { historiaEshteBosh } from '../src/ekranet/logjikaEHistorise';

describe('ekranet bosh (docs/DIZAJNI-faza-9.md)', () => {
  it('mban fjalët e dizajnit', () => {
    expect(BOSH_THESARI).toEqual({ titulli: 'Thesari pret fjalinë e parë', teksti: 'Kur lexon, mbaj shtypur një fjalë, prek «Gjithë fjalinë» dhe zgjidh ku jeton: Koka, Zemra, Barku ose Duart.', veprimi: 'Hap Bibliotekën' });
    expect(BOSH_RRUGA_E_RE).toEqual({ titulli: 'Rruga nis me një veprim', teksti: 'Te Thesari, zgjidh një fjali dhe «Ktheje në veprim». Çdo veprim i kryer shton bojë te Duart.', veprimi: 'Hap Thesarin' });
    expect(BOSH_HISTORIA_E_RE).toEqual({ titulli: 'Historia nis me leximin e parë', teksti: 'Çdo seancë leximi dhe çdo libër i mbaruar mblidhen këtu, javë pas jave.' });
  });
  it('Historia është bosh vetëm pa asnjë seancë dhe pa asnjë muaj', () => {
    expect(historiaEshteBosh([], [])).toBe(true);
  });
});
