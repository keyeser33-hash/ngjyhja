// A stand-in for expo-sqlite's database over node:sqlite, shared by the phone-store tests (not a test file).
// It models the two things the store relies on: `withExclusiveTransactionAsync` runs on its own "connection" (`t`), and while it is open a
// statement from the main connection waits (as a write waits on a busy database), so a query sent through the wrong object hangs the test.
type Db = { exec(s: string): void; prepare(s: string): { run(...a: unknown[]): { changes: number | bigint }; get(...a: unknown[]): unknown; all(...a: unknown[]): unknown[] } };


/** What the store did with the database, for the tests to read. */
export const statistika = { ekskluzive: 0, pergatitur: 0, finalizuar: 0 };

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
        d.exec('BEGIN');
        try { await f(brenda); d.exec('COMMIT'); } catch (e) { d.exec('ROLLBACK'); throw e; }
      } finally { mbyllur = null; lirohu(); }
    },
    closeAsync: async () => undefined,
  };
}
