// What someone was writing when the sheet went away waits for them (rule 118).
import { hiqDraftin, kaloDraftin, mbajDraftin, merrDraftin } from '../src/kontrata/draftet';

test('kept until it is saved or given up, one per idea and kind', () => {
  mbajDraftin('shenimi', 'a', { teksti: 'gjysma e një' }, null);
  mbajDraftin('veprimi', 'a', { teksti: 'Ec', afati: '2026-12-24' }, null);
  expect(merrDraftin('shenimi', 'a')).toEqual({ teksti: 'gjysma e një' });
  expect(merrDraftin('veprimi', 'a')).toEqual({ teksti: 'Ec', afati: '2026-12-24' });
  expect(merrDraftin('shenimi', 'b')).toBeNull();
  hiqDraftin('shenimi', 'a');
  expect(merrDraftin('shenimi', 'a')).toBeNull();
  expect(merrDraftin('veprimi', 'a')).not.toBeNull();
});
test('the words already stored, or an empty field that was empty, are no draft; an emptied one is', () => {
  mbajDraftin('shenimi', 'c', { teksti: 'i ri' }, 'i vjetër'); expect(merrDraftin('shenimi', 'c')).not.toBeNull();
  mbajDraftin('shenimi', 'c', { teksti: 'i vjetër' }, 'i vjetër'); expect(merrDraftin('shenimi', 'c')).toBeNull();
  mbajDraftin('shenimi', 'c', { teksti: '  ' }, null); expect(merrDraftin('shenimi', 'c')).toBeNull();
  mbajDraftin('shenimi', 'c', { teksti: '' }, 'i vjetër'); expect(merrDraftin('shenimi', 'c')).toEqual({ teksti: '' });
});
test('an idea caught again at another place takes its unfinished note along', () => {
  mbajDraftin('shenimi', 'vjeter', { teksti: 'x' }, null);
  kaloDraftin('shenimi', 'vjeter', 're');
  expect([merrDraftin('shenimi', 'vjeter'), merrDraftin('shenimi', 're')]).toEqual([null, { teksti: 'x' }]);
  kaloDraftin('shenimi', 'askush', 're');
  expect(merrDraftin('shenimi', 're')).toEqual({ teksti: 'x' });
});
