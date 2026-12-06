// Web: the same reader page runs in an iframe (srcDoc) and talks through postMessage.
import { createElement, useEffect, useImperativeHandle, useRef } from 'react';
import type { HostProps } from './host.types';

// srcDoc frames share the parent's origin, so that is the exact target ('*' only if the origin is opaque).
const cakti = () => (window.location.origin && window.location.origin !== 'null' ? window.location.origin : '*');

export function Host({ html, onMesazh, fonu, ref }: HostProps) {
  const fr = useRef<HTMLIFrameElement | null>(null);
  useImperativeHandle(ref, () => ({
    dergo(m) { fr.current?.contentWindow?.postMessage(JSON.stringify(m), cakti()); },
  }), []);
  useEffect(() => {
    const dgj = (ev: MessageEvent) => {
      if (ev.source === fr.current?.contentWindow && typeof ev.data === 'string') onMesazh(ev.data);
    };
    window.addEventListener('message', dgj);
    return () => window.removeEventListener('message', dgj);
  }, [onMesazh]);
  return createElement('iframe', {
    ref: fr,
    srcDoc: html,
    title: 'Lexuesi',
    'data-testid': 'lexuesi-kuadri',
    style: { border: 0, width: '100%', height: '100%', flex: 1, background: fonu },
  });
}
