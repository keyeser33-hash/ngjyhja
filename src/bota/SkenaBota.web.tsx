// Web: the scene runs in an iframe; the bridge is injected into the iframe document (same origin as the app).
import { Asset } from 'expo-asset';
import { createElement, useEffect, useImperativeHandle, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { HTML_SKENA } from './burimi';
import { NGJYRA } from '../kontrata/tema';
import type { SkenaProps } from './llojet';
import { STILI_I_HOSTIT } from './parapergatitja';
import { lexoNgaUra, ndertoSkriptinURes, urdhriPerSkenen, zarfPerUeb } from './ura';

const SKRIPTI = ndertoSkriptinURes();

const GABIMI = 'Skena nuk u hap. Provo përsëri.';

export function SkenaBota({ ref, onMesazh, onBoja, onRinis, onRinisPret, onGabim }: SkenaProps): ReactElement {
  const kuadri = useRef<HTMLIFrameElement | null>(null);
  const [nr, setNr] = useState(0);
  const src = Asset.fromModule(HTML_SKENA).uri;

  const kthim = useRef({ onMesazh, onBoja, onRinis, onRinisPret, onGabim });
  kthim.current = { onMesazh, onBoja, onRinis, onRinisPret, onGabim };

  // The iframe is same-origin with the app; post to that origin only ('*' only if the origin cannot be worked out).
  let origjina = '*';
  try {
    const o = new URL(src, window.location.href).origin;
    if (o && o !== 'null') origjina = o;
  } catch { /* keep '*' */ }

  useImperativeHandle(ref, () => ({
    dergo(m) {
      const u = urdhriPerSkenen(m);
      const w = kuadri.current?.contentWindow;
      if (u && w) w.postMessage(zarfPerUeb(u), origjina);
    },
  }), [origjina]);

  useEffect(() => {
    const h = (e: MessageEvent) => {
      const w = kuadri.current?.contentWindow;
      if (!w || e.source !== w) return;
      const r = lexoNgaUra(e.data);
      if (!r) return;
      if (r.lloji === 'rinis') { kthim.current.onRinis(); setNr((n) => n + 1); }
      else if (r.lloji === 'rinis-pret') kthim.current.onRinisPret();
      else if (r.lloji === 'numri') kthim.current.onBoja(r.boja);
      else kthim.current.onMesazh(r.m);
    };
    window.addEventListener('message', h);
    return () => window.removeEventListener('message', h);
  }, []);

  const kurHapet = () => {
    try {
      const d = kuadri.current?.contentDocument;
      if (!d) throw new Error('pa akses');
      const stili = d.createElement('style');
      stili.textContent = STILI_I_HOSTIT; // the same edge-to-edge figure as on a phone; the viewport of an iframe is its own size
      d.head.appendChild(stili);
      const el = d.createElement('script');
      el.textContent = SKRIPTI;
      d.head.appendChild(el);
    } catch (e) {
      console.warn('Ura nuk u lidh me skenën (iframe nga një origjinë tjetër):', e);
      kthim.current.onGabim(GABIMI);
    }
  };

  return createElement('iframe', {
    key: nr,
    ref: kuadri,
    src,
    title: 'Bota 3D',
    onLoad: kurHapet,
    style: { border: 0, width: '100%', height: '100%', flex: 1, backgroundColor: NGJYRA.nateThelle },
  });
}
