// The curated shelf against docs/RAFTI.md: every book has its people and years written down, and nobody in the list died too recently (contract rule 34).
import { readFileSync } from 'fs';
import { join } from 'path';
import { FUSHAT, eshteNendarje } from '../src/kontrata/plani';
import { RAFTI_I_KURUAR } from '../src/kontrata/rafti';

/** The last year of death (or of publication, for unnamed work) that is free on the day the list was checked: 2026 - 70 - 1. */
const VITI_I_FUNDIT = 1955;
const dokumenti = readFileSync(join(__dirname, '..', 'docs', 'RAFTI.md'), 'utf8');
const pjesa = (nga: string, deri: string): string => dokumenti.slice(dokumenti.indexOf(nga), dokumenti.indexOf(deri));
const rreshtat = pjesa('## Lista', '## Lënë jashtë').split('\n').filter((r) => r.startsWith('| `')).map((r) => {
  const [, celesi, titulli, autori, teTjeret, shenim] = r.split('|').map((x) => x.trim());
  return { celesi: celesi.replace(/`/g, ''), titulli, njerezit: `${autori}; ${teTjeret}`, autori, shenim };
});
const librat = RAFTI_I_KURUAR.flatMap((s) => s.librat);

describe('rafti i zgjedhur dhe docs/RAFTI.md', () => {
  test('çdo libër është në të dyja listat, një herë', () => {
    expect(rreshtat.map((r) => r.celesi)).toEqual(librat.map((l) => l.celesi));
    expect(new Set(librat.map((l) => l.celesi)).size).toBe(librat.length);
  });

  test('titulli dhe faqja e burimit janë të njëjta', () => {
    librat.forEach((l, i) => {
      const [, titulli, faqja] = /^\[(.+)\]\((\S+)\)$/.exec(rreshtat[i].titulli) ?? [];
      expect(titulli).toBe(l.titulli);
      expect(encodeURI(decodeURI(faqja))).toBe(l.faqja);
    });
  });

  test('çdo autor ka vitin, dhe askush nuk ka vdekur pas 1955-s', () => {
    for (const r of rreshtat) {
      expect(`${r.celesi} ${r.autori}`).toMatch(/\((v\. \d+( p\.e\.s\.)?|lashtësi)\)/);
      const vitet = [...r.njerezit.matchAll(/\((?:v\.|botuar) (\d+)\)/g)].map((m) => Number(m[1]));
      for (const viti of vitet) expect({ libri: r.celesi, viti, kalon: viti <= VITI_I_FUNDIT }).toEqual({ libri: r.celesi, viti, kalon: true });
    }
  });

  test('asnjë libër i lënë jashtë nuk është në raft', () => {
    const jashte = pjesa('## Lënë jashtë', '## Çfarë u provua').split('\n').filter((r) => /^\| \d/.test(r)).flatMap((r) => r.split('|')[1].split(',').map((x) => x.trim()));
    expect(jashte).toEqual(expect.arrayContaining(['45109', '148', '2500', '132']));
    for (const numri of jashte) expect(librat.map((l) => l.celesi)).not.toContain(`gutenberg:${numri}`);
  });

  test('çdo nënndarje e planit ka të paktën një libër falas', () => {
    for (const l of librat) expect(eshteNendarje(l.vendi!.fusha, l.vendi!.nendarja)).toBe(true);
    const mbushura = new Set(librat.map((l) => `${l.vendi!.fusha}/${l.vendi!.nendarja}`));
    expect(FUSHAT.flatMap((f) => f.nendarjet.map((n) => `${f.kodi}/${n.kodi}`)).filter((k) => !mbushura.has(k))).toEqual([]);
  });
});
