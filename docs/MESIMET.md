# Mësimet e aplikacionit

Çdo gabim i gjetur gjatë ndërtimit dhe rregulli që mëson. Ditari i skenës 3D është më vete, te `docs/MESIMET-skena.md`.

1. **Shablloni i Expo-s vjen me SDK 58, më i ri se njohuria e modelit.** Para çdo API-je të Expo-s lexohen dokumentet e versionit (`https://docs.expo.dev/versions/v58.0.0/`), dhe paketat shtohen me `npx expo install`, që të përputhen me SDK-në.
2. **Nënagjentët nuk arritën te dokumentet e Expo-s (leja u refuzua).** Kur dokumenti i versionit nuk hapet, burimi janë tipet e paketës së instaluar (`node_modules/<paketa>/build/*.d.ts`), dhe raporti e thotë hapur që dokumenti nuk u lexua.
3. **react-native-webview 14: `WebView` nuk ka `ref` të tipizuar.** Referenca mbahet me një tip të ngushtë tonin dhe një `cast` në një vend të vetëm.
4. **TypeScript 6 me React 19 nuk ka `JSX` global.** Përdoret `ReactElement` ose `import type { JSX } from 'react'`.
5. **`StyleSheet.absoluteFillObject` nuk është më në React Native 0.88.** Përdoret `StyleSheet.absoluteFill`.
6. **`location.reload()` brenda një WebView të ngarkuar me `html` + `baseUrl` hap një faqe bosh.** Për të rinisur skenën, faqja i dërgon hostit `{t:'rinis'}` dhe hosti e rimonton WebView-in.
7. **epub.js kërkon `JSZip` si global para vetes, dhe pdf.js 6 është vetëm ESM.** Radha në `ndertimi.mjs` është jszip, epub.js, pastaj pdf.js (ndërtimi `legacy`).
8. **Mesazhi `boja` vendos të gjitha vendet njëherësh.** Kush do të ndryshojë një vend, dërgon bojën e plotë me vlerat e tjera të pandryshuara; përndryshe vendet e tjera bien në 0.
9. **Një mesazh pa fushën e vet e rrëzonte urën, dhe një madhësi pjese 0 e bllokonte ciklin pa fund.** Çdo funksion që merr të dhëna nga jashtë kontrollon formën para se t'i përdorë; testet mbajnë nga një rast për secilën.
10. **Ura mund të fshinte idetë e vetë përdoruesit.** Ura nuk fshin kurrë idetë e përdoruesit: shton dhe heq vetëm hyrjet që ka krijuar vetë, të shënuara me `ura: 1`, dhe nuk shtyp `#b-clear`. Gjendja e hostit nuk është e vërteta: pas çdo rimontimi ura raporton numrin real nga ruajtja e skenës, para `gati`.
11. **`injectedJavaScript` nis vetëm pasi faqja është ngarkuar, dhe skena merr një stil nga rrjeti.** Ura injektohet me `injectedJavaScriptBeforeContentLoaded` dhe e pret vetë skenën.
12. **Guaska nuk kishte zona të sigurta dhe `splash` në `app.json` shpërfillej.** Zonat e sigurta i mban guaska (`react-native-safe-area-context`); ekrani i hapjes vendoset te shtojca `expo-splash-screen`, jo në fushën e vjetër `splash`.
13. **Një libër i madh mund ta rrëzonte aplikacionin.** base64 mbahet disa herë në kujtesë, afërsisht 5 herë madhësia e skedarit. Çdo hyrje skedari ka kufi madhësie (40 MB) të kontrolluar para leximit, copat dërgohen një nga një, dhe çdo WebView ka `onRenderProcessGone` dhe `onContentProcessDidTerminate`, përndryshe aplikacioni mbyllet pa mesazh.
14. **Një EPUB i panjohur mund të ngarkonte përmbajtje nga interneti.** Faqja e lexuesit ka CSP pa rrjet dhe roje navigimi. `base-uri 'none'` bllokon `<base>` që përdor epub.js, prandaj nuk vihet.
15. **Gabimet e bibliotekave dilnin anglisht te përdoruesi.** Përdoruesi sheh një fjali të thjeshtë shqip; detaji i papërpunuar shkon vetëm te `console.warn`.
16. **Asgjë nga faza 0 nuk është parë në një telefon të vërtetë.** Kontrolli në shfletues pa kartë grafike jep vetëm krahasime; shpejtësia dhe prekja maten në telefonin e pronarit.
