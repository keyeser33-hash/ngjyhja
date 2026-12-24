// A stand-in for expo-sqlite's database over node:sqlite, shared by the phone-store tests (not a test file).
// It models what the store meets on a phone: `withExclusiveTransactionAsync` runs on its own "connection" (`t`), and while it is open a
// statement from the main connection waits (as a write waits on a busy database), so a query sent through the wrong object hangs the test.
// That connection is a new one, as in expo-sqlite (Transaction.createAsync, useNewConnection), so nothing set on the main one holds there:
// foreign keys are off (no ON DELETE CASCADE) and nothing waits for a lock until the store says so. Many tests use a database in memory, which
// a second real connection cannot see; the pragmas are therefore put to what a new connection has, and back when it is closed.
type Db = { exec(s: string): void; prepare(s: string): { run(...a: unknown[]): { changes: number | bigint }; get(...a: unknown[]): unknown; all(...a: unknown[]): unknown[] } };

/** What the store did with the database, for the tests to read. `paPritje`: exclusive transactions that never set busy_timeout, which on a
 *  phone fail at once ("database is locked") when they meet a write of the main connection. */
export const statistika = { ekskluzive: 0, pergatitur: 0, finalizuar: 0, paPritje: 0 };

/** Kept by SQLite for each connection apart; 0 on a new one. */
const PER_LIDHJE = ['foreign_keys', 'busy_timeout'] as const;
const pragma = (d: Db, emri: string): number => Number(Object.values(d.prepare(`PRAGMA ${emri}`).get() as object)[0]);

export function krijoDbMock(d: Db): Record<string, unknown> {
  let mbyllur: Promise<void> | null = null;
  const lidhja = (pret: () => Promise<void> | null) => {
    const pritje = async () => { for (let p = pret(); p; p = pret()) await p; };
    return {
      execAsync: async (s: string) => { await pritje(); d.exec(s); },
      getFirstAsync: async (s: string, p: unknown[] = []) => { await pritje(); return d.prepare(s).get(...p) ?? null; },
      getAllAsync: async (s: string, p: unknown[] = []) => { await pritje(); return d.prepare(s).all(...p); },
      runAsync: async (s: string, p: unknown[] = []) => { await pritje(); return { changes: Number(d.prepare(s).run(...p).changes) }; },
      prepareAsync: async (s: string) => { statistika.pergatitur++; return {
        executeAsync: async (p: unknown[] = []) => { await pritje(); return { changes: Number(d.prepare(s).run(...p).changes), resetAsync: async () => undefined }; },
        finalizeAsync: async () => { statistika.finalizuar++; },
      }; },
    };
  };
  const kryesore = lidhja(() => mbyllur);
  const brenda = lidhja(() => null);
  return {
    ...kryesore,
    withTransactionAsync: async (f: () => Promise<void>) => { await kryesore.execAsync('BEGIN'); try { await f(); d.exec('COMMIT'); } catch (e) { d.exec('ROLLBACK'); throw e; } },
    withExclusiveTransactionAsync: async (f: (t: unknown) => Promise<void>) => {
      statistika.ekskluzive++;
      let lirohu!: () => void;
      mbyllur = new Promise<void>((z) => { lirohu = z; });
      try {
        const kryesorja = PER_LIDHJE.map((p) => [p, pragma(d, p)] as const);
        for (const p of PER_LIDHJE) d.exec(`PRAGMA ${p} = 0`);
        try {
          d.exec('BEGIN');
          try { await f(brenda); d.exec('COMMIT'); } catch (e) { d.exec('ROLLBACK'); throw e; }
        } finally {
          if (pragma(d, 'busy_timeout') === 0) statistika.paPritje++;
          for (const [p, vlera] of kryesorja) d.exec(`PRAGMA ${p} = ${vlera}`);
        }
      } finally { mbyllur = null; lirohu(); }
    },
    closeAsync: async () => undefined,
  };
}
