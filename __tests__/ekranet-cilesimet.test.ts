import { ORA_BAZE_E_KUJTESES } from '../src/kontrata/aplikacioni';
import type { PermbledhjaERikthimit } from '../src/kontrata/kopja';
import {
  ASGJE_E_RE, KUJTESA_VETEM_NE_TELEFON, LEJA_E_REFUZUAR, fjaliaEKujteses, ndezurNeFakt, numriMeEmrin, pasKerkeses, rreshtatERikthimit, shfaqjaEKujteses, tekstiIKopjesSeFundit,
} from '../src/ekranet/logjikaECilesimeve';

const p = (o: Partial<PermbledhjaERikthimit> = {}): PermbledhjaERikthimit => ({ libra: 0, idete: 0, planet: 0, seancat: 0, vazot: 0, libraPaSkedar: 0, teAnashkaluara: 0, ...o });

describe('numriMeEmrin', () => {
  it('uses the singular only for one', () => {
    expect(numriMeEmrin(1, 'libër', 'libra')).toBe('1 libër');
    expect(numriMeEmrin(3, 'libër', 'libra')).toBe('3 libra');
    expect(numriMeEmrin(0, 'libër', 'libra')).toBe('0 libra');
  });
});

describe('rreshtatERikthimit', () => {
  it('lists every count with the right form', () => {
    expect(rreshtatERikthimit(p({ libra: 3, idete: 41, planet: 6, seancat: 28, vazot: 2 }))).toEqual(['U shtuan 3 libra, 41 ide, 6 veprime, 28 seanca, 2 vazo.']);
  });
  it('uses the singular everywhere', () => {
    expect(rreshtatERikthimit(p({ libra: 1, idete: 1, planet: 1, seancat: 1, vazot: 1 }))).toEqual(['U shtuan 1 libër, 1 ide, 1 veprim, 1 seancë, 1 vazo.']);
  });
  it('leaves out zero counts', () => {
    expect(rreshtatERikthimit(p({ idete: 2, seancat: 5 }))).toEqual(['U shtuan 2 ide, 5 seanca.']);
  });
  it('says plainly when nothing was added', () => {
    expect(rreshtatERikthimit(p())).toEqual([ASGJE_E_RE]);
    expect(ASGJE_E_RE).toBe('Asgjë e re: gjithçka ishte tashmë në telefon.');
  });
  it('adds the file-less line only when books came back without a file', () => {
    expect(rreshtatERikthimit(p({ libra: 3, libraPaSkedar: 2 }))).toEqual(['U shtuan 3 libra.', "2 libra janë pa skedar: hapi te Biblioteka për t'i shtuar."]);
    expect(rreshtatERikthimit(p({ libra: 1, libraPaSkedar: 1 }))[1]).toBe('1 libër është pa skedar: hapi te Biblioteka për ta shtuar.');
    expect(rreshtatERikthimit(p({ libra: 3 }))).toHaveLength(1);
  });
  it('mentions skipped rows without alarm', () => {
    expect(rreshtatERikthimit(p({ idete: 1, teAnashkaluara: 2 }))).toEqual(['U shtuan 1 ide.', '2 rreshta të dëmtuar u lanë jashtë.']);
    expect(rreshtatERikthimit(p({ idete: 1, teAnashkaluara: 1 }))[1]).toBe('1 rresht i dëmtuar u la jashtë.');
  });
});

describe('tekstiIKopjesSeFundit', () => {
  it('says there is no backup yet', () => {
    expect(tekstiIKopjesSeFundit(null)).toBe('Ende pa kopje');
    expect(tekstiIKopjesSeFundit('jo-date')).toBe('Ende pa kopje');
  });
  it('shows the local day and month', () => {
    expect(tekstiIKopjesSeFundit(new Date(2026, 11, 6, 12).toISOString())).toBe('Kopja e fundit: 6 dhj');
  });
});

describe('fjaliaEKujteses', () => {
  it('names the time and the goal rule', () => {
    expect(fjaliaEKujteses(ORA_BAZE_E_KUJTESES)).toBe("Çdo ditë në 20:00. Kur e ke arritur qëllimin e ditës, s'të kujton.");
    expect(fjaliaEKujteses({ ora: 7, minuta: 45 })).toContain('07:45');
  });
});

describe('leja e kujtesës', () => {
  it('leaves the switch on only when the phone allows', () => {
    expect(pasKerkeses('ok')).toEqual({ ndezur: true, mesazhi: null });
    expect(pasKerkeses('pa-leje')).toEqual({ ndezur: false, mesazhi: LEJA_E_REFUZUAR });
    expect(LEJA_E_REFUZUAR).toBe('Pa problem. Mund ta ndezësh më vonë te Cilësimet.');
    expect(pasKerkeses('pa-mbeshtetje')).toEqual({ ndezur: false, mesazhi: KUJTESA_VETEM_NE_TELEFON });
  });
  it('shows pa-leje when a stored "on" lost its permission', () => {
    expect(ndezurNeFakt(true, 'ok')).toBe(true);
    expect(ndezurNeFakt(true, 'pa-leje')).toBe(false);
    expect(ndezurNeFakt(true, 'pa-mbeshtetje')).toBe(false);
    expect(ndezurNeFakt(false, 'ok')).toBe(false);
    expect(ndezurNeFakt(true, null)).toBe(true);
  });
  it('picks the section to show', () => {
    expect(shfaqjaEKujteses('ok')).toBe('normale');
    expect(shfaqjaEKujteses(null)).toBe('normale');
    expect(shfaqjaEKujteses('pa-leje')).toBe('pa-leje');
    expect(shfaqjaEKujteses('pa-mbeshtetje')).toBe('pa-mbeshtetje');
  });
});
