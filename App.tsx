import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { EkraniBota } from './src/bota';
import { EkraniLexuesi } from './src/lexuesi';

// Phase 0 shell: two proofs behind one switch. Real navigation arrives in phase 3.
type Pamja = 'bota' | 'lexuesi';

export default function App() {
  const [pamja, vendosPamjen] = useState<Pamja>('bota');
  // The reader stays mounted once opened, so switching tabs does not close the open book.
  // The scene is unmounted while hidden: a hidden WebView would keep drawing and drain the battery.
  const [lexuesiHapur, vendosLexuesinHapur] = useState(false);
  const shko = (p: Pamja) => { if (p === 'lexuesi') vendosLexuesinHapur(true); vendosPamjen(p); };
  const neLexues = pamja === 'lexuesi';
  return (
    <SafeAreaProvider>
      {/* The shell owns the safe areas (status bar, notch, navigation bar); screens lay out inside them. */}
      <SafeAreaView style={[s.rrenja, neLexues && s.rrenjaLexues]} edges={['top', 'left', 'right']}>
        <StatusBar style={neLexues ? 'dark' : 'light'} />
        <View style={s.trupi}>
          {pamja === 'bota' && <EkraniBota />}
          {lexuesiHapur && <View style={neLexues ? s.trupi : s.fshehur}><EkraniLexuesi /></View>}
        </View>
        <SafeAreaView edges={['bottom']} style={s.fundi}>
          <View style={s.shiriti} accessibilityRole="tablist">
            {(['bota', 'lexuesi'] as const).map((p) => (
              <Pressable key={p} onPress={() => shko(p)} accessibilityRole="tab" accessibilityState={{ selected: pamja === p }} style={[s.buton, pamja === p && s.butonAktiv]}>
                <Text style={[s.tekst, pamja === p && s.tekstAktiv]}>{p === 'bota' ? 'Bota' : 'Lexuesi'}</Text>
              </Pressable>
            ))}
          </View>
        </SafeAreaView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const s = StyleSheet.create({
  rrenja: { flex: 1, backgroundColor: '#10152b' },
  rrenjaLexues: { backgroundColor: '#f6f1e7' },
  trupi: { flex: 1 },
  fshehur: { display: 'none' },
  fundi: { backgroundColor: '#0b0f20' },
  shiriti: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingVertical: 8 },
  buton: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 14, borderWidth: 1, borderColor: 'rgba(232,236,255,0.25)' },
  butonAktiv: { backgroundColor: '#e8ecff', borderColor: '#e8ecff' },
  tekst: { color: '#e8ecff', fontSize: 15, fontWeight: '600' },
  tekstAktiv: { color: '#10152b' },
});
