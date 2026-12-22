// Native (Android, iOS): the scene runs in react-native-webview. Web uses SkenaBota.web.tsx.
import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';
import { useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import type { ComponentType, ReactElement, Ref } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';
import type { WebViewMessageEvent } from 'react-native-webview';
import type { WebViewProps } from 'react-native-webview/lib/WebView';
import { HTML_SHKRONJAT, HTML_SKENA } from './burimi';
import { NGJYRA } from '../kontrata/tema';
import type { SkenaProps } from './llojet';
import { pergatitSkenen } from './parapergatitja';
import { BAZA_URL, lexoNgaUra, ndertoSkriptinURes, skriptPerNativ, urdhriPerSkenen } from './ura';

const SKRIPTI = ndertoSkriptinURes();

// The package types do not declare a ref on the component; at run time the ref has injectJavaScript.
type WebViewMe = { injectJavaScript(js: string): void };
const WV = WebView as unknown as ComponentType<WebViewProps & { ref?: Ref<WebViewMe> }>;

/** Read a bundled page as text: from the dev server in development, from the app's files in a build. */
async function lexoAsetin(moduli: number): Promise<string> {
  const [aseti] = await Asset.loadAsync(moduli);
  const uri = aseti.localUri ?? aseti.uri;
  if (/^https?:/i.test(uri)) {
    const r = await fetch(uri);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.text();
  }
  return new File(uri).text();
}

/** The scene ready for a phone: its width, its typefaces from the app and nothing asked from the web. Without the typefaces it opens with the phone's own. */
async function lexoSkenen(): Promise<string> {
  const [html, shkronjat] = await Promise.all([
    lexoAsetin(HTML_SKENA),
    lexoAsetin(HTML_SHKRONJAT).catch((e: unknown) => { console.warn('Shkronjat e skenës nuk u lexuan:', e); return null; }),
  ]);
  return pergatitSkenen(html, shkronjat);
}

const GABIMI = 'Skena nuk u hap. Provo përsëri.';

export function SkenaBota({ ref, onMesazh, onBoja, onRinis, onRinisPret, onGabim }: SkenaProps): ReactElement {
  const wv = useRef<WebViewMe>(null);
  const [html, setHtml] = useState<string | null>(null);
  const [nr, setNr] = useState(0);

  useEffect(() => {
    let gjalle = true;
    lexoSkenen().then(
      (h) => { if (gjalle) setHtml(h); },
      (e) => { console.warn('Skena nuk u lexua:', e); if (gjalle) onGabim(GABIMI); },
    );
    return () => { gjalle = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useImperativeHandle(ref, () => ({
    dergo(m) {
      const u = urdhriPerSkenen(m);
      if (u && wv.current) wv.current.injectJavaScript(skriptPerNativ(u));
    },
  }), []);

  const kurMesazh = useCallback((e: WebViewMessageEvent) => {
    const r = lexoNgaUra(e.nativeEvent.data);
    if (!r) return;
    if (r.lloji === 'rinis') { onRinis(); setNr((n) => n + 1); } else if (r.lloji === 'rinis-pret') onRinisPret(); else if (r.lloji === 'numri') onBoja(r.boja); else onMesazh(r.m);
  }, [onMesazh, onBoja, onRinis, onRinisPret]);

  const kurGabim = useCallback((hollesi: unknown) => {
    console.warn('Gabim në WebView:', hollesi);
    onGabim(GABIMI);
  }, [onGabim]);

  if (html === null) return <View style={s.mbushje} />;
  return (
    <WV
      key={nr}
      ref={wv}
      style={s.mbushje}
      source={{ html, baseUrl: BAZA_URL }}
      originWhitelist={[BAZA_URL + '*', 'about:blank']}
      javaScriptEnabled
      domStorageEnabled
      // Before content loads: the bridge waits for the scene itself (lesson 11).
      injectedJavaScriptBeforeContentLoaded={SKRIPTI}
      onMessage={kurMesazh}
      // External links never replace the scene.
      onShouldStartLoadWithRequest={(r) => r.url === 'about:blank' || r.url.startsWith(BAZA_URL)}
      onError={(e) => kurGabim(e.nativeEvent)}
      onHttpError={(e) => kurGabim(e.nativeEvent)}
      onRenderProcessGone={(e) => kurGabim(e.nativeEvent)}
      onContentProcessDidTerminate={(e) => kurGabim(e.nativeEvent)}
      setSupportMultipleWindows={false}
      allowsInlineMediaPlayback
      // The figure's sound (off until the user turns it on) must start without a touch on the page.
      mediaPlaybackRequiresUserAction={false}
      // The page takes the phone's text size from the app (`perpara.shkalla`), the same on both systems and with a limit; Android would add its own on top.
      textZoom={100}
      scrollEnabled={false}
      bounces={false}
      overScrollMode="never"
      showsHorizontalScrollIndicator={false}
      showsVerticalScrollIndicator={false}
      accessibilityLabel="Bota 3D"
    />
  );
}

const s = StyleSheet.create({ mbushje: { flex: 1, backgroundColor: NGJYRA.nateThelle } });
