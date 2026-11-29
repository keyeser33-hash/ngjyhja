import { useCallback, useEffect, useRef, useState, type JSX } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import type { Pozicioni } from '../kontrata/modeli';
import { Host } from './Host';
import type { HostiLexuesit } from './host.types';
import {
  GABIM_AFATI, GABIM_FAQJA, GABIM_JO_LIBER, GABIM_LEXUESI_MBYLLUR, detajiGabimit, gjeneroMesazhet, kontrolloMadhesine,
  llojiNgaBase64, mesazhiGabimit, parsoMesazhin, pozicioniNgaMesazhi, tekstiPozicionit,
  type LlojiSkedarit, type MesazhNgaFaqja,
} from './logjika';
import { lexoSkedarin, ngarkoFaqen } from './skedaret';
import { SHEMBULL_EPUB_B64, SHEMBULL_PDF_B64 } from './shembuj';

type Faza = 'bosh' | 'ngarkim' | 'gati' | 'gabim';
type Libri = { b64: string; lloji: LlojiSkedarit; emri: string };
type LibriMeta = { lloji: LlojiSkedarit; emri: string }; // what the screen needs; the big base64 string lives only in a ref
type PozMesazh = Extract<MesazhNgaFaqja, { t: 'pozicioni' }>;

const LIBER_PROVE = 'liber-prove'; // phase 0 only: no database yet, so no real book id
const AFATI_MS = 30_000; // longest wait for the reader page, and for the book to open

export function EkraniLexuesi(): JSX.Element {
  const [faqjaHtml, setFaqjaHtml] = useState<string | null>(null);
  const [gabimiFaqes, setGabimiFaqes] = useState<string | null>(null);
  const [libri, setLibri] = useState<LibriMeta | null>(null);
  const [celesi, setCelesi] = useState(0); // remounts the reader page to retry
  const [faza, setFaza] = useState<Faza>('bosh');
  const [gabimi, setGabimi] = useState<string | null>(null);
  const [poz, setPoz] = useState<PozMesazh | null>(null);
  const [pozicioni, setPozicioni] = useState<Pozicioni | null>(null);
  const [zgjedhja, setZgjedhja] = useState<string | null>(null);
  const host = useRef<HostiLexuesit>(null);
  const b64Ref = useRef<Libri | null>(null); // the only copy of the book; kept for "Provo përsëri", cleared when the book is replaced
  const afatiRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fshiAfatin = useCallback(() => {
    if (afatiRef.current !== null) { clearTimeout(afatiRef.current); afatiRef.current = null; }
  }, []);
  const filloAfatin = useCallback(() => {
    fshiAfatin();
    afatiRef.current = setTimeout(() => {
      afatiRef.current = null;
      setGabimi(GABIM_AFATI); setFaza('gabim');
    }, AFATI_MS);
  }, [fshiAfatin]);
  useEffect(() => fshiAfatin, [fshiAfatin]); // unmount

  const ngarkoFaqjen = useCallback(() => {
    setGabimiFaqes(null);
    ngarkoFaqen().then(setFaqjaHtml, (e) => { console.warn('lexuesi: faqja nuk u ngarkua:', detajiGabimit(e)); setGabimiFaqes(GABIM_FAQJA); });
  }, []);
  useEffect(ngarkoFaqjen, [ngarkoFaqjen]);

  const hapLiber = (l: Libri) => {
    b64Ref.current = l;
    setLibri({ lloji: l.lloji, emri: l.emri }); setPoz(null); setPozicioni(null); setZgjedhja(null); setGabimi(null);
    setFaza('ngarkim'); setCelesi((k) => k + 1); filloAfatin();
  };

  const raporto = (e: unknown, mesazhi?: string) => {
    console.warn('lexuesi:', detajiGabimit(e));
    fshiAfatin(); setGabimi(mesazhi ?? mesazhiGabimit(e)); setFaza('gabim');
  };

  const zgjidh = async () => {
    try {
      const r = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true, multiple: false });
      if (r.canceled || r.assets.length === 0) return;
      setFaza('ngarkim'); setGabimi(null);
      const a = r.assets[0];
      const madh = kontrolloMadhesine(a.size); // size known: refuse before reading the file
      if (madh) throw new Error(madh);
      let b64: string | null = await lexoSkedarin(a);
      const madh2 = kontrolloMadhesine(a.size, b64.length); // size unknown: check after reading
      if (madh2) throw new Error(madh2);
      const lloji = llojiNgaBase64(b64);
      if (!lloji) throw new Error(GABIM_JO_LIBER);
      hapLiber({ b64, lloji, emri: a.name });
      b64 = null;
    } catch (e) {
      b64Ref.current = null;
      console.warn('lexuesi:', detajiGabimit(e));
      setGabimi(mesazhiGabimit(e)); setFaza('gabim'); setLibri(null);
    }
  };

  const onMesazh = useCallback((raw: string) => {
    const m = parsoMesazhin(raw);
    if (!m) return;
    if (m.t === 'faqja_gati') {
      const l = b64Ref.current;
      if (l) {
        filloAfatin(); // now wait for 'gati'
        for (const x of gjeneroMesazhet(l.b64, l.lloji)) host.current?.dergo(x); // one chunk at a time, no full second copy
      }
    } else if (m.t === 'gati') { fshiAfatin(); setFaza('gati'); }
    else if (m.t === 'pozicioni') { setPoz(m); setPozicioni(pozicioniNgaMesazhi(LIBER_PROVE, m)); }
    else if (m.t === 'zgjedhja') setZgjedhja(m.teksti);
    else if (m.t === 'gabim') raporto(m.mesazhi);
  }, [filloAfatin, fshiAfatin]);

  const onGabimHost = useCallback((mbyllur: boolean, detaji: string) => {
    console.warn('lexuesi: host:', detaji);
    fshiAfatin(); setGabimi(mbyllur ? GABIM_LEXUESI_MBYLLUR : GABIM_FAQJA); setFaza('gabim');
  }, [fshiAfatin]);

  const provoPerseri = () => {
    if (libri && b64Ref.current) { setFaza('ngarkim'); setGabimi(null); setCelesi((k) => k + 1); filloAfatin(); } else void zgjidh();
  };

  const mesazhiPozicionit = tekstiPozicionit(poz);
  const kaLiber = libri !== null && faqjaHtml !== null;

  return (
    <View style={s.rrenja}>
      <View style={s.krye}>
        <Pressable accessibilityRole="button" testID="btn-zgjidh" onPress={zgjidh} style={s.butoniKryesor}>
          <Text style={s.tekstButoni}>Zgjidh një PDF ose EPUB</Text>
        </Pressable>
        <View style={s.shembuj}>
          <Pressable accessibilityRole="button" testID="btn-shembull-pdf" style={s.butoniVogel}
            onPress={() => hapLiber({ b64: SHEMBULL_PDF_B64, lloji: 'pdf', emri: 'Shembull PDF' })}>
            <Text style={s.tekstVogel}>Shembull PDF</Text>
          </Pressable>
          <Pressable accessibilityRole="button" testID="btn-shembull-epub" style={s.butoniVogel}
            onPress={() => hapLiber({ b64: SHEMBULL_EPUB_B64, lloji: 'epub', emri: 'Shembull EPUB' })}>
            <Text style={s.tekstVogel}>Shembull EPUB</Text>
          </Pressable>
        </View>
        {libri && <Text style={s.emri} numberOfLines={1}>{libri.emri}</Text>}
      </View>

      <View style={s.lexuesi}>
        {gabimiFaqes && (
          <Gabim mesazhi={gabimiFaqes} onProvo={ngarkoFaqjen} />
        )}
        {!gabimiFaqes && !faqjaHtml && <Ngarkim tekst="Po përgatitet lexuesi…" />}
        {!gabimiFaqes && faqjaHtml && !libri && faza !== 'gabim' && faza !== 'ngarkim' && (
          <View style={s.qender} testID="gjendje-bosh"><Text style={s.bosh}>Zgjidh një libër</Text></View>
        )}
        {kaLiber && <Host key={celesi} ref={host} html={faqjaHtml} onMesazh={onMesazh} onGabim={onGabimHost} />}
        {faza === 'ngarkim' && (libri || !gabimiFaqes) && faqjaHtml && (
          <View style={s.mbulese} testID="gjendje-ngarkim"><Ngarkim tekst="Po hapet libri…" /></View>
        )}
        {faza === 'gabim' && gabimi && (
          <View style={s.mbulese} testID="gjendje-gabim"><Gabim mesazhi={gabimi} onProvo={provoPerseri} /></View>
        )}
      </View>

      <View style={s.kontrollet}>
        <Pressable accessibilityRole="button" testID="btn-mbrapa" accessibilityLabel="Faqja e mëparshme" disabled={faza !== 'gati'} style={[s.butoniFaqes, faza !== 'gati' && s.joAktiv]}
          onPress={() => host.current?.dergo({ t: 'faqja', drejt: 'mbrapa' })}>
          <Text style={s.tekstButoni}>‹ Mbrapa</Text>
        </Pressable>
        <Text style={s.pozicioni} testID="teksti-pozicionit">{mesazhiPozicionit || '—'}</Text>
        <Pressable accessibilityRole="button" testID="btn-para" accessibilityLabel="Faqja tjetër" disabled={faza !== 'gati'} style={[s.butoniFaqes, faza !== 'gati' && s.joAktiv]}
          onPress={() => host.current?.dergo({ t: 'faqja', drejt: 'para' })}>
          <Text style={s.tekstButoni}>Para ›</Text>
        </Pressable>
      </View>

      <View style={s.paneli} testID="paneli-zgjedhjes">
        <ScrollView style={{ maxHeight: 96 }}>
          <Text style={s.zgjedhja}>
            {zgjedhja ? `Fjalia e zgjedhur: ${zgjedhja}` : 'Mbaj shtypur mbi tekst për të zgjedhur një fjali.'}
          </Text>
        </ScrollView>
        {__DEV__ && pozicioni && <Text style={s.diag} testID="pozicioni-json">{JSON.stringify(pozicioni)}</Text>}
      </View>
    </View>
  );
}

function Ngarkim({ tekst }: { tekst: string }) {
  return (
    <View style={s.qender}>
      <ActivityIndicator size="large" color="#6b4e2e" />
      <Text style={s.bosh}>{tekst}</Text>
    </View>
  );
}

function Gabim({ mesazhi, onProvo }: { mesazhi: string; onProvo: () => void }) {
  return (
    <View style={[s.qender, s.faqeGabim]}>
      <Text style={s.bosh} accessibilityRole="alert">{mesazhi}</Text>
      <Pressable accessibilityRole="button" testID="btn-provo" onPress={onProvo} style={s.butoniKryesor}>
        <Text style={s.tekstButoni}>Provo përsëri</Text>
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  rrenja: { flex: 1, backgroundColor: '#f6f1e7' },
  krye: { padding: 12, gap: 8 },
  shembuj: { flexDirection: 'row', gap: 8 },
  emri: { color: '#555', fontSize: 13 },
  butoniKryesor: { minHeight: 48, borderRadius: 10, backgroundColor: '#6b4e2e', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  butoniVogel: { minHeight: 48, flex: 1, borderRadius: 10, borderWidth: 1, borderColor: '#6b4e2e', alignItems: 'center', justifyContent: 'center' },
  tekstVogel: { color: '#6b4e2e', fontSize: 15, fontWeight: '600' },
  tekstButoni: { color: '#fff', fontSize: 16, fontWeight: '600' },
  lexuesi: { flex: 1, minHeight: 200 },
  qender: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 },
  faqeGabim: { backgroundColor: '#f6f1e7' },
  mbulese: { ...StyleSheet.absoluteFill as object, backgroundColor: '#f6f1e7' },
  bosh: { fontSize: 18, color: '#333', textAlign: 'center' },
  kontrollet: { flexDirection: 'row', alignItems: 'center', padding: 8, gap: 8 },
  butoniFaqes: { minHeight: 48, minWidth: 110, borderRadius: 10, backgroundColor: '#6b4e2e', alignItems: 'center', justifyContent: 'center' },
  joAktiv: { opacity: 0.4 },
  pozicioni: { flex: 1, textAlign: 'center', fontSize: 16, color: '#222' },
  paneli: { padding: 12, borderTopWidth: 1, borderTopColor: '#d8cdb8', backgroundColor: '#fffaf0', minHeight: 72 },
  zgjedhja: { fontSize: 16, color: '#222' },
  diag: { marginTop: 4, fontSize: 10, color: '#888' },
});
