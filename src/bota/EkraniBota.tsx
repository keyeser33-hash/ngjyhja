import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BOJA_BOSH } from '../kontrata/mesazhet';
import type { Boja, MesazhNgaSkena, Varianti } from '../kontrata/mesazhet';
import { SkenaBota } from './SkenaBota';
import type { SkenaRef } from './llojet';
import { emriVariantit } from './ura';

const KOHA_MAKS_MS = 30000;
const HAPI = 0.25;

type Faza = 'ngarkim' | 'gati' | 'gabim';

const GABIMI = 'Skena nuk u hap. Provo përsëri.';

export function EkraniBota(): ReactElement {
  const skena = useRef<SkenaRef>(null);
  const boja = useRef<Boja>({ ...BOJA_BOSH });
  const [ky, setKy] = useState(0);
  const [faza, setFazaState] = useState<Faza>('ngarkim');
  const fazaRef = useRef<Faza>('ngarkim');
  const setFaza = useCallback((f: Faza) => { fazaRef.current = f; setFazaState(f); }, []);
  const [gabimi, setGabimi] = useState('');
  const [varianti, setVarianti] = useState<Varianti | null>(null);
  const [ms, setMs] = useState<number | null>(null);
  const [zemra, setZemra] = useState(0);

  // A scene that never reports ready is an error, not an endless spinner.
  useEffect(() => {
    if (faza !== 'ngarkim') return;
    const t = setTimeout(() => {
      setGabimi(GABIMI);
      setFaza('gabim');
    }, KOHA_MAKS_MS);
    return () => clearTimeout(t);
  }, [faza, ky, setFaza]);

  const kurMesazh = useCallback((m: MesazhNgaSkena) => {
    if (m.t === 'gati') {
      setVarianti(m.varianti);
      setFaza('gati');
      skena.current?.dergo({ t: 'diag', aktiv: true }); // the page is new after every start: ask again
    } else if (m.t === 'diag') {
      setMs(m.msKuader);
      setVarianti(m.varianti);
    } else if (m.t === 'gabim') {
      console.warn('Gabim nga skena:', m.mesazhi);
      if (fazaRef.current === 'ngarkim') { setGabimi(GABIMI); setFaza('gabim'); }
    }
  }, [setFaza]);

  // The truth from the scene's storage (the bridge's own ideas), so the next change starts from it, not from 0.
  const kurBoja = useCallback((b: Boja) => { boja.current = { ...b }; setZemra(b.zemra); }, []);

  const kurRinis = useCallback(() => { setFaza('ngarkim'); setMs(null); }, [setFaza]);
  const kurGabim = useCallback((t: string) => { setGabimi(t); setFaza('gabim'); }, [setFaza]);

  const riprovo = () => {
    setGabimi('');
    setMs(null);
    setVarianti(null);
    setFaza('ngarkim');
    setKy((k) => k + 1);
  };

  const shtoBoje = () => {
    const vlera = boja.current.zemra >= 1 ? 0 : Math.min(1, boja.current.zemra + HAPI);
    boja.current = { ...boja.current, zemra: vlera };
    setZemra(vlera);
    skena.current?.dergo({ t: 'boja', boja: boja.current });
  };

  return (
    <View style={s.rrenja}>
      <SkenaBota key={ky} ref={skena} onMesazh={kurMesazh} onBoja={kurBoja} onRinis={kurRinis} onGabim={kurGabim} />

      {faza === 'gati' && (
        <View style={s.siper} pointerEvents="none">
          <Text style={s.diag}>
            {ms === null ? 'Kuadri: po matet…' : `Kuadri: ${ms.toFixed(1)} ms`}
            {' · skena: '}{varianti ? emriVariantit(varianti) : '?'}
          </Text>
          {varianti === 'pa3d' && (
            <Text style={s.shenim}>Kjo pajisje nuk e hap 3D-në. Bota shfaqet pa 3D.</Text>
          )}
        </View>
      )}

      {faza === 'gati' && varianti !== 'pa3d' && (
        <Pressable
          style={s.buton}
          onPress={shtoBoje}
          accessibilityRole="button"
          accessibilityLabel="Shto bojë te Zemra"
        >
          <Text style={s.butonTekst}>Shto bojë te Zemra</Text>
          <Text style={s.butonVlera}>{Math.round(zemra * 100)}%</Text>
        </Pressable>
      )}

      {faza === 'ngarkim' && (
        <View style={s.mbulese}>
          <Text style={s.titull} accessibilityLiveRegion="polite">Po hapet bota…</Text>
        </View>
      )}

      {faza === 'gabim' && (
        <View style={s.mbulese}>
          <Text style={s.titull}>Bota nuk u hap</Text>
          {!!gabimi && <Text style={s.detaj}>{gabimi}</Text>}
          <Pressable style={s.buton2} onPress={riprovo} accessibilityRole="button" accessibilityLabel="Provo përsëri">
            <Text style={s.butonTekst}>Provo përsëri</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  rrenja: { flex: 1, backgroundColor: '#0b0d12' },
  siper: { position: 'absolute', top: 8, left: 12, right: 12 },
  diag: { color: '#e8e6e1', fontSize: 12, backgroundColor: 'rgba(0,0,0,0.55)', alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, overflow: 'hidden' },
  shenim: { color: '#f2d9a0', fontSize: 12, marginTop: 6, backgroundColor: 'rgba(0,0,0,0.55)', alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, overflow: 'hidden' },
  buton: { position: 'absolute', bottom: 32, alignSelf: 'center', minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 20, borderRadius: 24, backgroundColor: '#E86A92' },
  buton2: { marginTop: 20, minHeight: 48, justifyContent: 'center', paddingHorizontal: 24, borderRadius: 24, backgroundColor: '#E86A92' },
  butonTekst: { color: '#fff', fontSize: 16, fontWeight: '600' },
  butonVlera: { color: '#fff', fontSize: 14, opacity: 0.85 },
  mbulese: { ...StyleSheet.absoluteFill, backgroundColor: '#0b0d12', alignItems: 'center', justifyContent: 'center', padding: 24 },
  titull: { color: '#e8e6e1', fontSize: 18 },
  detaj: { color: '#a9a69f', fontSize: 13, marginTop: 10, textAlign: 'center' },
});
