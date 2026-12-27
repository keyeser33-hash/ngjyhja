import { ORA_BAZE_E_KUJTESES } from '../src/kontrata/aplikacioni';
import type { PermbledhjaERikthimit } from '../src/kontrata/kopja';
import {
  ASGJE_E_RE, KUJTESA_GABIM, KUJTESA_VETEM_NE_TELEFON, LEJA_E_REFUZUAR, LEJA_E_REFUZUAR_NE_CILESIME, kopjaDuhetPyetur, fjaliaEKujteses, ndezurNeFakt, numriMeEmrin, pasKerkeses, rreshtatERikthimit, shfaqjaEKujteses, tekstiIKopjesSeFundit,
} from '../src/ekranet/logjikaECilesimeve';

const p = (o: Partial<PermbledhjaERikthimit> = {}): PermbledhjaERikthimit => ({ libra: 0, idete: 0, planet: 0, seancat: 0, vazot: 0, libraPaSkedar: 0, vazotMeVend: 0, teAnashkaluara: 0, ...o });

describe('numriMeEmrin', () => {
  it('uses the singular only for one', () => {
    expect(numriMeEmrin(1, 'libër', 'libra')).toBe('1 libër');
    expect(numriMeEmrin(3, 'libër', 'libra')).toBe('3 libra');
    expect(numriMeEmrin(0, 'libër', 'libra')).toBe('0 libra');
  });
});

describe('rreshtatERikthimit', () => {
  it('lists every count with the right form', () => {
    expect(rreshtatERikthimit(p({ libra: 3, idete: 41, planet: 6, seancat: 28, vazot: 2 }))).toEqual(['U shtuan 3 libra, 41 ide, 6 veprime, 28 seanca, 2 vende në plan.']);
  });
  it('uses the singular everywhere', () => {
    expect(rreshtatERikthimit(p({ libra: 1, idete: 1, planet: 1, seancat: 1, vazot: 1 }))).toEqual(['U shtuan 1 libër, 1 ide, 1 veprim, 1 seancë, 1 vend në plan.']);
  });
  it('leaves out zero counts', () => {
    expect(rreshtatERikthimit(p({ idete: 2, seancat: 5 }))).toEqual(['U shtuan 2 ide, 5 seanca.']);
  });
  it('says plainly when nothing was added', () => {
    expect(rreshtatERikthimit(p())).toEqual([ASGJE_E_RE]);
    expect(ASGJE_E_RE).toBe('Asgjë e re: gjithçka ishte tashmë në telefon.');
  });
  it('adds the file-less line only when books came back without a file', () => {
    expect(rreshtatERikthimit(p({ libra: 3, libraPaSkedar: 2 }))).toEqual(['U shtuan 3 libra.', '2 libra janë pa skedar: hapi te Biblioteka për t’i shtuar.']);
    expect(rreshtatERikthimit(p({ libra: 1, libraPaSkedar: 1 }))[1]).toBe('1 libër është pa skedar: hape te Biblioteka për ta shtuar.');
    expect(rreshtatERikthimit(p({ libra: 3 }))).toHaveLength(1);
  });
  it('mentions skipped rows without alarm', () => {
    expect(rreshtatERikthimit(p({ idete: 1, teAnashkaluara: 2 }))).toEqual(['U shtua 1 ide.', '2 rreshta të dëmtuar u lanë jashtë.']);
    expect(rreshtatERikthimit(p({ idete: 1, teAnashkaluara: 1 }))[1]).toBe('1 rresht i dëmtuar u la jashtë.');
  });
});

describe('tekstiIKopjesSeFundit', () => {
  it('says there is no backup yet', () => {
    expect(tekstiIKopjesSeFundit(null)).toBe('Ende pa kopje');
    expect(tekstiIKopjesSeFundit('jo-date')).toBe('Ende pa kopje');
  });
  it('shows the local day and month', () => {
    expect(tekstiIKopjesSeFundit(new Date(2026, 11, 6, 12).toISOString(), new Date(2026, 11, 27))).toBe('Kopja e fundit: 6 dhj');
  });
  it('does not tell a day that is still to come as the day of a copy', () => {
    expect(tekstiIKopjesSeFundit(new Date(2028, 1, 6, 12).toISOString(), new Date(2026, 11, 27))).toBe('Data e kopjes së fundit nuk dihet');
  });
});

describe('fjaliaEKujteses', () => {
  it('names the time and the goal rule', () => {
    expect(fjaliaEKujteses(ORA_BAZE_E_KUJTESES)).toBe('Çdo ditë rreth orës 20:00. Kur e ke arritur qëllimin e ditës, s’të kujton.');
    expect(fjaliaEKujteses({ ora: 7, minuta: 45 })).toContain('07:45');
  });
});

describe('vazot me vend', () => {
  it('thotë një rresht të vetën, jo si dëm', () => {
    expect(rreshtatERikthimit(p({ vazot: 1, vazotMeVend: 1 }))).toEqual(['U shtua 1 vend në plan.', '1 libër e kishte tashmë vendin në plan; u la ashtu.']);
    expect(rreshtatERikthimit(p({ vazotMeVend: 3 }))).toEqual([ASGJE_E_RE, '3 libra e kishin tashmë vendin në plan; u lanë ashtu.']);
  });
  it('vihet para rreshtave të dëmtuar dhe i mban të ndarë', () => {
    const r = rreshtatERikthimit(p({ idete: 1, vazotMeVend: 2, teAnashkaluara: 1 }));
    expect(r).toEqual(['U shtua 1 ide.', '2 libra e kishin tashmë vendin në plan; u lanë ashtu.', '1 rresht i dëmtuar u la jashtë.']);
  });
  it('zero nuk shfaqet', () => {
    expect(rreshtatERikthimit(p({ idete: 1 }))).toHaveLength(1);
  });
});

describe('leja e kujtesës', () => {
  it('leaves the switch on only when the phone allows', () => {
    expect(pasKerkeses('ok')).toEqual({ ndezur: true, mesazhi: null });
    expect(pasKerkeses('pa-mbeshtetje')).toEqual({ ndezur: false, mesazhi: KUJTESA_VETEM_NE_TELEFON });
    expect(pasKerkeses('gabim')).toEqual({ ndezur: false, mesazhi: KUJTESA_GABIM });
    expect(KUJTESA_GABIM).toBe('Kujtesa nuk u vendos. Provo përsëri.');
  });
  it('refusal text: the first-steps text never shows in Cilësimet', () => {
    expect(pasKerkeses('pa-leje', 'hapat')).toEqual({ ndezur: false, mesazhi: LEJA_E_REFUZUAR });
    expect(LEJA_E_REFUZUAR).toBe('S’ka problem. Mund ta ndezësh më vonë te Cilësimet.');
    expect(pasKerkeses('pa-leje')).toEqual({ ndezur: false, mesazhi: LEJA_E_REFUZUAR_NE_CILESIME });
    expect(pasKerkeses('pa-leje', 'cilesimet').mesazhi).toBe('Njoftimet nuk u lejuan. Mund t’i lejosh te cilësimet e telefonit.');
  });
  it('shows the switch for a stored "on" only when the phone allows or errs', () => {
    expect(ndezurNeFakt(true, 'ok')).toBe(true);
    expect(ndezurNeFakt(true, 'pa-leje')).toBe(false);
    expect(ndezurNeFakt(true, 'pa-mbeshtetje')).toBe(false);
    expect(ndezurNeFakt(true, 'pa-pyetur')).toBe(false);
    expect(ndezurNeFakt(true, 'gabim')).toBe(true);
    expect(ndezurNeFakt(false, 'ok')).toBe(false);
    expect(ndezurNeFakt(true, null)).toBe(true);
  });
  it('what the section shows for each of the five states (and before the phone answered)', () => {
    const normale = { rreshti: true, kutiaPaLeje: false, mesazhi: null };
    expect(shfaqjaEKujteses('ok')).toEqual(normale);
    expect(shfaqjaEKujteses(null)).toEqual(normale);
    // Not asked yet: the switch asks when turned on; no warning box.
    expect(shfaqjaEKujteses('pa-pyetur')).toEqual(normale);
    expect(shfaqjaEKujteses('pa-leje')).toEqual({ rreshti: true, kutiaPaLeje: true, mesazhi: null });
    expect(shfaqjaEKujteses('pa-mbeshtetje')).toEqual({ rreshti: false, kutiaPaLeje: false, mesazhi: 'Kujtesa punon vetëm në telefon.' });
    expect(shfaqjaEKujteses('gabim')).toEqual({ rreshti: true, kutiaPaLeje: false, mesazhi: 'Kujtesa nuk u vendos. Provo përsëri.' });
  });
});

describe('kopja e fundit', () => {
  it('on a phone the person is asked; the web download counts at once', () => {
    expect(kopjaDuhetPyetur('ios')).toBe(true);
    expect(kopjaDuhetPyetur('android')).toBe(true);
    expect(kopjaDuhetPyetur('web')).toBe(false);
  });
});
