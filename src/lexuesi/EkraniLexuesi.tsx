import { useCallback, useEffect, useMemo, useRef, useState, type JSX } from 'react';
import { AccessibilityInfo, ActivityIndicator, AppState, BackHandler, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import type { Id, Pozicioni } from '../kontrata/modeli';
import { CILESIMET_BAZE, GabimDepoje, type CilesimetLeximit, type Depo, type TemaLeximit } from '../kontrata/depo';
import { HAPESIRA, PREKJA_MIN, RREZE, SHKRONJA } from '../kontrata/tema';
import { Host } from './Host';
import type { HostiLexuesit } from './host.types';
import {
  AFATI_RUAJTJES_MS, GABIM_AFATI, GABIM_DEPOJA, GABIM_FAQJA, GABIM_JO_LIBER, GABIM_JO_NE_RAFT, GABIM_LEXUESI_MBYLLUR, GABIM_LIBER_LETRE,
  SHKRONJA_MAKS, SHKRONJA_MIN, PDF_SHKRONJA_MIN, TEMAT,
  celesiPozicionit, detajiGabimit, duhetRuajtur, gjeneroMesazhet, hapShkronjat, kontrolloMadhesine, krijoPamjen, llojiNgaBase64,
  mesazhiGabimit, ngaPozicioni, ngjyratETemes, parsoMesazhin, pozicioniFillestar, pozicioniNgaMesazhi, rregulloShkronjat,
  tekstiMadhesise, vendiPerShirit,
  type LlojiSkedarit, type MesazhNgaFaqja, type NgjyratTemes,
} from './logjika';
import { ngarkoFaqen } from './skedaret';

type Faza = 'ngarkim' | 'gati' | 'mungon' | 'gabim';
type PozMesazh = Extract<MesazhNgaFaqja, { t: 'pozicioni' }>;
const AFATI_MS = 30_000; // longest silence while waiting for the reader page, or for the book to open (restarted on every sign of progress)
const AFATI_MAKS_MS = 180_000; // overall ceiling for opening, however much progress there is

export function EkraniLexuesi(p: { depo: Depo; liberId: Id; onMbyll: () => void }): JSX.Element {
  const { depo, liberId, onMbyll } = p;
  const [faqjaHtml, setFaqjaHtml] = useState<string | null>(null);
  const [faza, setFaza] = useState<Faza>('ngarkim');
  const [gabimi, setGabimi] = useState<string | null>(null);
  const [titulli, setTitulli] = useState('');
  const [lloji, setLloji] = useState<LlojiSkedarit | null>(null);
  const [poz, setPoz] = useState<PozMesazh | null>(null);
  const [cil, setCil] = useState<CilesimetLeximit>(CILESIMET_BAZE);
  const [paneliHapur, setPaneliHapur] = useState(false);
  const [paAnimacion, setPaAnimacion] = useState(false);
  const [provo, setProvo] = useState(0); // remounts the reader page and reloads everything
  const [hostiNdez, setHostiNdez] = useState(false);

  const host = useRef<HostiLexuesit>(null);
  const depoRef = useRef(depo); depoRef.current = depo;
  const b64Ref = useRef<{ b64: string; lloji: LlojiSkedarit; nga: { faqja?: number; cfi?: string } | undefined } | null>(null);
  const faqjaPergjigjur = useRef(false); // the page said faqja_gati: it can take messages
  const gatiRef = useRef(false); // the book has finished opening: only now may a position be saved
  const kufiriHapjes = useRef(0); // time after which the open timer is no longer restarted
  const pozRef = useRef<Pozicioni | null>(null);
  const ruajtur = useRef<string | null>(null);
  const kohaNdryshimit = useRef(0);
  const rrjeta = useRef<ReturnType<typeof setTimeout> | null>(null); // position debounce
  const afatiRef = useRef<ReturnType<typeof setTimeout> | null>(null); // open timeout
  const cilRef = useRef(cil); cilRef.current = cil;
  const paAnimRef = useRef(paAnimacion); paAnimRef.current = paAnimacion;
  const zinxhiriCil = useRef<Promise<void>>(Promise.resolve());

  // ---- saving the position
  const ruaj = useCallback((kaluarMs: number, menjehere: boolean) => {
    if (rrjeta.current !== null) { clearTimeout(rrjeta.current); rrjeta.current = null; }
    const pz = pozRef.current;
    if (!pz || !duhetRuajtur({ gati: gatiRef.current, pozicioni: pz, celesiRuajtur: ruajtur.current, kaluarMs, menjehere })) return;
    const celesi = celesiPozicionit(pz), para = ruajtur.current;
    ruajtur.current = celesi; // set before the write so a second call cannot write the same place twice
    depoRef.current.ruajPozicionin(pz).catch((e: unknown) => {
      console.warn('lexuesi: pozicioni nuk u ruajt:', detajiGabimit(e));
      if (ruajtur.current === celesi) ruajtur.current = para;
    });
  }, []);
  const planifikoRuajtjen = useCallback(() => {
    if (rrjeta.current !== null) clearTimeout(rrjeta.current);
    rrjeta.current = setTimeout(() => { rrjeta.current = null; ruaj(AFATI_RUAJTJES_MS, false); }, AFATI_RUAJTJES_MS);
  }, [ruaj]);

  const fshiAfatin = useCallback(() => {
    if (afatiRef.current !== null) { clearTimeout(afatiRef.current); afatiRef.current = null; }
  }, []);
  const filloAfatin = useCallback(() => {
    fshiAfatin();
    const mbetur = Math.max(0, Math.min(AFATI_MS, kufiriHapjes.current - Date.now()));
    afatiRef.current = setTimeout(() => { afatiRef.current = null; ruaj(0, true); gatiRef.current = false; setGabimi(GABIM_AFATI); setFaza('gabim'); }, mbetur);
  }, [fshiAfatin, ruaj]);

  // leaving the screen (Mbaro, the Android back button, anything that unmounts): save what is unsaved, drop timers and the book
  useEffect(() => () => { ruaj(0, true); fshiAfatin(); b64Ref.current = null; }, [ruaj, fshiAfatin]);
  useEffect(() => {
    const a = AppState.addEventListener('change', (s) => { if (s !== 'active') ruaj(0, true); });
    return () => a.remove();
  }, [ruaj]);

  // ---- Android back: while the "Aa" panel is open it closes the panel, not the book
  useEffect(() => {
    if (!paneliHapur || Platform.OS === 'web') return undefined; // the web build has no hardware back button
    const a = BackHandler.addEventListener('hardwareBackPress', () => { setPaneliHapur(false); return true; });
    return () => a.remove();
  }, [paneliHapur]);

  // ---- reduced motion
  useEffect(() => {
    let gjalle = true;
    AccessibilityInfo.isReduceMotionEnabled().then((v) => { if (gjalle) setPaAnimacion(v); }, () => undefined);
    const a = AccessibilityInfo.addEventListener('reduceMotionChanged', setPaAnimacion);
    return () => { gjalle = false; a.remove(); };
  }, []);

  // ---- load: the book, its saved place, the look, the file
  useEffect(() => {
    let gjalle = true;
    const deshtim = (e: unknown, mesazhi?: string) => {
      console.warn('lexuesi:', detajiGabimit(e));
      if (!gjalle) return;
      fshiAfatin(); setHostiNdez(false); setGabimi(mesazhi ?? mesazhiGabimit(e)); setFaza('gabim');
    };
    (async () => {
      gatiRef.current = false; faqjaPergjigjur.current = false; pozRef.current = null; ruajtur.current = null;
      b64Ref.current = null; setHostiNdez(false); setGabimi(null); setFaza('ngarkim'); setPoz(null); setPaneliHapur(false); setTitulli(''); setLloji(null);
      let html: string;
      try { html = faqjaHtml ?? await ngarkoFaqen(); } catch (e) { return deshtim(e, GABIM_FAQJA); }
      if (!gjalle) return;
      setFaqjaHtml(html);
      let rreshti, pozRuajtur, cilesimet: CilesimetLeximit, b64: string;
      try {
        rreshti = (await depo.listoLibrat()).find((x) => x.liber.id === liberId);
        if (!gjalle) return;
        if (!rreshti) { setFaza('mungon'); return; }
        setTitulli(rreshti.liber.titulli);
        if (rreshti.liber.lloji === 'leter' || rreshti.liber.skedari === null) return deshtim(GABIM_LIBER_LETRE, GABIM_LIBER_LETRE);
        pozRuajtur = await depo.merrPozicionin(liberId); // a failure here stops the opening: never open at page 1 and then overwrite the saved place
        cilesimet = await depo.merrCilesimet().catch((e: unknown) => { console.warn('lexuesi: cilësimet:', detajiGabimit(e)); return CILESIMET_BAZE; });
        if (!gjalle) return;
        b64 = await depo.lexoSkedarin(liberId);
      } catch (e) { return deshtim(e, e instanceof GabimDepoje ? e.mesazhi : GABIM_DEPOJA); }
      if (!gjalle) return;
      const madh = kontrolloMadhesine(null, b64.length);
      if (madh) return deshtim(madh, madh);
      const l = llojiNgaBase64(b64);
      if (!l) return deshtim(GABIM_JO_LIBER, GABIM_JO_LIBER);
      setCil({ tema: cilesimet.tema, madhesiaShkronjave: rregulloShkronjat(cilesimet.madhesiaShkronjave) });
      cilRef.current = { tema: cilesimet.tema, madhesiaShkronjave: rregulloShkronjat(cilesimet.madhesiaShkronjave) };
      setLloji(l);
      setPoz(pozicioniFillestar(pozRuajtur, l, rreshti.liber.faqeGjithsej));
      b64Ref.current = { b64, lloji: l, nga: ngaPozicioni(pozRuajtur, l) };
      kufiriHapjes.current = Date.now() + AFATI_MAKS_MS; setHostiNdez(true); filloAfatin();
    })().catch((e) => deshtim(e));
    return () => { gjalle = false; };
    // faqjaHtml is read once on purpose: it never changes after the first load
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [depo, liberId, provo, filloAfatin, fshiAfatin]);

  // ---- messages from the page
  const dergoPamjen = useCallback(() => {
    if (faqjaPergjigjur.current) host.current?.dergo(krijoPamjen(cilRef.current, paAnimRef.current));
  }, []);
  useEffect(dergoPamjen, [cil, paAnimacion, dergoPamjen]);

  const onMesazh = useCallback((raw: string) => {
    const m = parsoMesazhin(raw);
    if (!m) return;
    if (m.t === 'faqja_gati') {
      const l = b64Ref.current;
      if (!l) return;
      faqjaPergjigjur.current = true;
      dergoPamjen(); // the look first, so the first page is already in the right colours
      filloAfatin(); // now wait for 'gati'
      for (const x of gjeneroMesazhet(l.b64, l.lloji, l.nga)) { host.current?.dergo(x); if (x.t === 'pjese') filloAfatin(); } // one chunk at a time, no full second copy; each chunk restarts the timer
      b64Ref.current = null; // the page has the book now; a retry reads the file again
    } else if (m.t === 'gati') {
      fshiAfatin(); gatiRef.current = true; setFaza('gati');
    } else if (m.t === 'pozicioni') {
      if (!gatiRef.current) return; // never before the book has opened
      setPoz(m);
      const pz = pozicioniNgaMesazhi(liberId, m);
      pozRef.current = pz;
      if (m.fillestar) { ruajtur.current = celesiPozicionit(pz); return; } // the page marked this as the place the book opened at (also when it fell back to the start): it is not a reading step and must not overwrite the saved place
      kohaNdryshimit.current = Date.now();
      planifikoRuajtjen();
    } else if (m.t === 'ecuria') {
      if (!gatiRef.current && afatiRef.current !== null) filloAfatin(); // the page is still parsing the book
    } else if (m.t === 'shenim') {
      console.warn('lexuesi: shënim nga faqja:', m.mesazhi); // late and not fatal: the open book stays
    } else if (m.t === 'gabim') {
      console.warn('lexuesi:', m.mesazhi);
      ruaj(0, true); fshiAfatin(); gatiRef.current = false; setHostiNdez(false); setGabimi(mesazhiGabimit(m.mesazhi)); setFaza('gabim');
    }
  }, [dergoPamjen, filloAfatin, fshiAfatin, liberId, planifikoRuajtjen, ruaj]);

  const onGabimHost = useCallback((mbyllur: boolean, detaji: string) => {
    console.warn('lexuesi: host:', detaji);
    ruaj(0, true); fshiAfatin(); gatiRef.current = false; faqjaPergjigjur.current = false;
    setHostiNdez(false); setGabimi(mbyllur ? GABIM_LEXUESI_MBYLLUR : GABIM_FAQJA); setFaza('gabim');
  }, [fshiAfatin, ruaj]);

  // ---- actions
  const mbaro = () => { ruaj(0, true); onMbyll(); };
  const ndrysho = (c: Partial<CilesimetLeximit>) => {
    const re: CilesimetLeximit = { ...cilRef.current, ...c };
    cilRef.current = re; setCil(re);
    zinxhiriCil.current = zinxhiriCil.current.then(() => depoRef.current.ruajCilesimet(re)).catch((e: unknown) => console.warn('lexuesi: cilësimet nuk u ruajtën:', detajiGabimit(e)));
  };
  const kthe = (drejt: 'para' | 'mbrapa') => host.current?.dergo({ t: 'faqja', drejt });

  // ---- look of the chrome
  const n = ngjyratETemes(cil.tema);
  const st = useMemo(() => stilet(n), [n]);
  const gati = faza === 'gati';
  const vendi = vendiPerShirit(poz);
  const llojiAktual: LlojiSkedarit = lloji ?? 'epub';
  const min = llojiAktual === 'pdf' ? PDF_SHKRONJA_MIN : SHKRONJA_MIN;
  const madh = rregulloShkronjat(cil.madhesiaShkronjave);

  return (
    <View style={st.rrenja} testID="ekrani-lexuesi">
      <View style={st.krye}>
        <View style={st.titulliKuti}>
          <Text style={st.titulli} numberOfLines={1} accessibilityRole="header" testID="titulli">{titulli}</Text>
          {vendi !== '' && <Text style={st.vendi} accessibilityLabel={`Vendi: ${vendi}`} testID="vendi">{vendi}</Text>}
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Mbaro leximin" testID="btn-mbaro" onPress={mbaro} style={st.butoni}>
          <Text style={st.tekstButoni}>Mbaro</Text>
        </Pressable>
      </View>

      <View style={st.lexuesi}>
        {faqjaHtml !== null && hostiNdez && (faza === 'ngarkim' || faza === 'gati') && (
          <Host key={provo} ref={host} html={faqjaHtml} fonu={n.fonu} onMesazh={onMesazh} onGabim={onGabimHost} />
        )}
        {faza === 'ngarkim' && (
          <View style={st.mbulese} testID="gjendje-ngarkim">
            <ActivityIndicator size="large" color={n.teksti} />
            <Text style={st.mesazhi} accessibilityLiveRegion="polite">Po hapet libri…</Text>
          </View>
        )}
        {faza === 'mungon' && (
          <View style={st.mbulese} testID="gjendje-mungon">
            <Text style={st.mesazhi} accessibilityRole="alert">{GABIM_JO_NE_RAFT}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Kthehu" testID="btn-kthehu" onPress={onMbyll} style={st.butoniKryesor}>
              <Text style={st.tekstKryesor}>Kthehu</Text>
            </Pressable>
          </View>
        )}
        {faza === 'gabim' && (
          <View style={st.mbulese} testID="gjendje-gabim">
            <Text style={st.mesazhi} accessibilityRole="alert">{gabimi}</Text>
            <View style={st.rreshtiButonash}>
              <Pressable accessibilityRole="button" accessibilityLabel="Provo përsëri" testID="btn-provo" onPress={() => setProvo((k) => k + 1)} style={st.butoniKryesor}>
                <Text style={st.tekstKryesor}>Provo përsëri</Text>
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel="Kthehu" testID="btn-kthehu" onPress={onMbyll} style={st.butoni}>
                <Text style={st.tekstButoni}>Kthehu</Text>
              </Pressable>
            </View>
          </View>
        )}

        {gati && paneliHapur && (
          <View style={st.paneli} testID="paneli-pamjes">
            <View style={st.rreshtiPanelit}>
              <Pressable accessibilityRole="button" accessibilityLabel={llojiAktual === 'pdf' ? 'Zvogëlo faqen' : 'Zvogëlo shkronjat'} testID="btn-zvogelo"
                accessibilityState={{ disabled: madh <= min }} disabled={madh <= min} onPress={() => ndrysho({ madhesiaShkronjave: hapShkronjat(madh, -1, llojiAktual) })}
                style={[st.butoniKatror, madh <= min && st.joAktiv]}><Text style={st.tekstButoni}>A−</Text></Pressable>
              <Text style={st.vlera} accessibilityLiveRegion="polite" testID="vlera-madhesise">{tekstiMadhesise(llojiAktual, madh)}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel={llojiAktual === 'pdf' ? 'Zmadho faqen' : 'Zmadho shkronjat'} testID="btn-zmadho"
                accessibilityState={{ disabled: madh >= SHKRONJA_MAKS }} disabled={madh >= SHKRONJA_MAKS} onPress={() => ndrysho({ madhesiaShkronjave: hapShkronjat(madh, 1, llojiAktual) })}
                style={[st.butoniKatror, madh >= SHKRONJA_MAKS && st.joAktiv]}><Text style={st.tekstButoni}>A+</Text></Pressable>
            </View>
            <View style={st.rreshtiPanelit}>
              {TEMAT.map((t) => (
                <TemaButon key={t.tema} tema={t.tema} emri={t.emri} aktive={cil.tema === t.tema} onZgjidh={() => ndrysho({ tema: t.tema })} stilet={st} />
              ))}
            </View>
          </View>
        )}
      </View>

      <View style={st.fundi}>
        <Pressable accessibilityRole="button" accessibilityLabel="Faqja e mëparshme" testID="btn-mbrapa" disabled={!gati} accessibilityState={{ disabled: !gati }}
          onPress={() => kthe('mbrapa')} style={[st.butoniFaqes, !gati && st.joAktiv]}>
          <Text style={st.tekstButoni}>‹ Mbrapa</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Pamja e faqes" accessibilityState={{ expanded: paneliHapur, disabled: !gati }} testID="btn-aa"
          disabled={!gati} onPress={() => setPaneliHapur((v) => !v)} style={[st.butoniAa, paneliHapur && st.aktive, !gati && st.joAktiv]}>
          <Text style={[st.tekstButoni, paneliHapur && st.tekstAktive]}>Aa</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Faqja tjetër" testID="btn-para" disabled={!gati} accessibilityState={{ disabled: !gati }}
          onPress={() => kthe('para')} style={[st.butoniFaqes, !gati && st.joAktiv]}>
          <Text style={st.tekstButoni}>Para ›</Text>
        </Pressable>
      </View>
    </View>
  );
}

function TemaButon(p: { tema: TemaLeximit; emri: string; aktive: boolean; onZgjidh: () => void; stilet: ReturnType<typeof stilet> }) {
  const st = p.stilet;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Tema ${p.emri}`} accessibilityState={{ selected: p.aktive }} testID={`tema-${p.tema}`}
      onPress={p.onZgjidh} style={[st.butoniTema, p.aktive && st.aktive]}>
      <Text style={[st.tekstButoni, p.aktive && st.tekstAktive]}>{p.emri}</Text>
    </Pressable>
  );
}

function stilet(n: NgjyratTemes) {
  const butoni = { minHeight: PREKJA_MIN, borderRadius: RREZE.m, borderWidth: 1, borderColor: n.vija, alignItems: 'center' as const, justifyContent: 'center' as const, paddingHorizontal: HAPESIRA.l };
  return StyleSheet.create({
    rrenja: { flex: 1, backgroundColor: n.fonu },
    krye: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: HAPESIRA.l, paddingVertical: HAPESIRA.s, gap: HAPESIRA.m, minHeight: PREKJA_MIN + HAPESIRA.s },
    titulliKuti: { flex: 1, minWidth: 0 },
    titulli: { color: n.teksti, fontFamily: SHKRONJA.serif, fontSize: SHKRONJA.madhesi.l },
    vendi: { color: n.zbehte, fontSize: SHKRONJA.madhesi.s },
    lexuesi: { flex: 1 },
    mbulese: { ...StyleSheet.absoluteFill as object, backgroundColor: n.fonu, alignItems: 'center', justifyContent: 'center', gap: HAPESIRA.l, padding: HAPESIRA.xl },
    mesazhi: { color: n.teksti, fontFamily: SHKRONJA.serif, fontSize: SHKRONJA.madhesi.l, textAlign: 'center' },
    rreshtiButonash: { flexDirection: 'row', gap: HAPESIRA.m, flexWrap: 'wrap', justifyContent: 'center' },
    butoni,
    butoniKryesor: { ...butoni, backgroundColor: n.teksti, borderColor: n.teksti },
    tekstKryesor: { color: n.fonu, fontSize: SHKRONJA.madhesi.m, fontWeight: '600' },
    tekstButoni: { color: n.teksti, fontSize: SHKRONJA.madhesi.s, fontWeight: '600', textAlign: 'center' },
    fundi: { flexDirection: 'row', alignItems: 'center', gap: HAPESIRA.s, paddingHorizontal: HAPESIRA.m, paddingVertical: HAPESIRA.s, borderTopWidth: 1, borderTopColor: n.vija },
    butoniFaqes: { ...butoni, flex: 1, paddingHorizontal: HAPESIRA.s },
    butoniAa: { ...butoni, minWidth: PREKJA_MIN + HAPESIRA.l, paddingHorizontal: HAPESIRA.m },
    butoniKatror: { ...butoni, minWidth: PREKJA_MIN + HAPESIRA.m },
    butoniTema: { ...butoni, flex: 1, paddingHorizontal: HAPESIRA.s },
    aktive: { backgroundColor: n.teksti, borderColor: n.teksti },
    tekstAktive: { color: n.fonu },
    joAktiv: { opacity: 0.4 },
    paneli: { position: 'absolute', left: HAPESIRA.m, right: HAPESIRA.m, bottom: HAPESIRA.s, backgroundColor: n.fonu, borderWidth: 1, borderColor: n.vija, borderRadius: RREZE.l, padding: HAPESIRA.m, gap: HAPESIRA.m },
    rreshtiPanelit: { flexDirection: 'row', alignItems: 'center', gap: HAPESIRA.s, justifyContent: 'space-between' },
    vlera: { color: n.teksti, fontSize: SHKRONJA.madhesi.m, minWidth: 64, textAlign: 'center' },
  });
}
