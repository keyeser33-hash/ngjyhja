// Web: the scene runs in an iframe; the bridge is injected into the iframe document (same origin as the app).
import { Asset } from 'expo-asset';
import { createElement, useEffect, useImperativeHandle, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { HTML_SKENA } from './burimi';
import { NGJYRA } from '../kontrata/tema';
import type { SkenaProps } from './llojet';
import { STILI_I_HOSTIT } from './parapergatitja';
import { lexoNgaUra, ndertoSkriptinURes, skriptiIFillimit, urdhriPerSkenen, zarfPerUeb } from './ura';

const SKRIPTI = ndertoSkriptinURes();
/** On a phone the page waits for its file to be read; here the frame waits this long for the shelf to answer, so it too opens once. */
const PRITJA_E_KUADRIT_MS = 150;

/** The frame shares the app's storage, so what the scene starts from is written from here. */
function shkruajFillimin(skripti: string): void {
  const el = document.createElement('script');
  el.textContent = skripti;
  document.head.appendChild(el);
  el.remove();
}

export function SkenaBota({ ref, fillimi, onMesazh, onBoja, onRinis, onRinisPret, onGabim }: SkenaProps): ReactElement {
  const kuadri = useRef<HTMLIFrameElement | null>(null);
  const [nr, setNr] = useState(-1); // -1: no frame yet
  const src = Asset.fromModule(HTML_SKENA).uri;

  const kthim = useRef({ fillimi, onMesazh, onBoja, onRinis, onRinisPret, onGabim });
  kthim.current = { fillimi, onMesazh, onBoja, onRinis, onRinisPret, onGabim };

  const faqeERe = useRef(() => { shkruajFillimin(skriptiIFillimit(kthim.current.fillimi(), false)); setNr((n) => n + 1); });
  useEffect(() => { const t = setTimeout(faqeERe.current, PRITJA_E_KUADRIT_MS); return () => clearTimeout(t); }, []);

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
      if (r.lloji === 'rinis') { kthim.current.onRinis(); faqeERe.current(); }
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
      kthim.current.onGabim();
    }
  };

  if (nr < 0) return createElement('div', { style: { flex: 1, backgroundColor: NGJYRA.nateThelle } });
  return createElement('iframe', {
    key: nr,
    ref: kuadri,
    src,
    title: 'Bota 3D',
    onLoad: kurHapet,
    style: { border: 0, width: '100%', height: '100%', flex: 1, backgroundColor: NGJYRA.nateThelle },
  });
}
