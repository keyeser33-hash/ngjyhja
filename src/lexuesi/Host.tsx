// Phones: the reader page runs in a WebView. The page is handed over as an HTML string (no network).
import { useImperativeHandle, useRef } from 'react';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import type { HostProps } from './host.types';

/** Fake https origin: a real (non-opaque) origin so blob: URLs work, but `.invalid` never resolves, so nothing can load from it. */
export const BAZA_FAQES = 'https://lexuesi.ngjyhja.invalid/';

/** Navigation guard: only the page itself and in-page schemes. Everything else (links inside a book) is refused. */
export function lejoNavigimin(url: string): boolean {
  return url.startsWith(BAZA_FAQES) || url === 'about:blank' || url.startsWith('about:') || url.startsWith('blob:') || url.startsWith('data:');
}

export function Host({ html, onMesazh, onGabim, fonu, ref }: HostProps) {
  const wv = useRef<WebView<object>>(null);
  useImperativeHandle(ref, () => ({
    dergo(m) { wv.current?.injectJavaScript(`window.__nga(${JSON.stringify(m)});true;`); },
  }), []);
  return (
    <WebView<object>
      ref={wv}
      originWhitelist={[`${BAZA_FAQES}*`, 'about:*', 'blob:*', 'data:*']}
      source={{ html, baseUrl: BAZA_FAQES }}
      onShouldStartLoadWithRequest={(r) => lejoNavigimin(r.url)}
      onMessage={(e: WebViewMessageEvent) => onMesazh(e.nativeEvent.data)}
      onError={(e) => onGabim?.(false, e.nativeEvent.description)}
      onRenderProcessGone={() => onGabim?.(true, 'render process gone')} // Android
      onContentProcessDidTerminate={() => onGabim?.(true, 'content process terminated')} // iOS
      javaScriptEnabled
      domStorageEnabled
      allowFileAccess={false}
      setSupportMultipleWindows={false}
      bounces={false}
      overScrollMode="never"
      textZoom={100}
      style={{ flex: 1, backgroundColor: fonu }}
    />
  );
}
