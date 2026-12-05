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
16. **Njësia e përqindjes nuk ishte shkruar në kontratë.** `Pozicioni.perqind` është thyesë 0..1. Porosia për depon thoshte 0..100, dhe një kufizim në njësinë e gabuar do t'i kishte prishur të gjitha vendet e leximit. Njësia shkruhet te komenti i llojit, dhe porosia e lexon nga aty.
17. **Një modul amtar i ngarkuar në krye të skedarit e rrëzon gjithë aplikacionin kur mungon në ndërtim.** `expo-sqlite` ngarkohet brenda `hapDepon`, që mungesa e tij të bëhet gabimi i zakonshëm "Rafti nuk u hap", dhe figura hapet gjithsesi. Çdo paketë e re amtare kërkon ndërtim të ri për telefon.
18. **`withTransactionAsync` i expo-sqlite nuk është ekskluziv.** Dy thirrje njëkohësisht prishin njëra-tjetrën. Sot çdo shkrim është një urdhër i vetëm dhe nuk ka nevojë për radhë; çdo shkrim i ardhshëm me disa urdhra kalon nëpër një radhë të vetme. Butonat që fshijnë ose shtojnë mbrohen me një `ref` të vendosur menjëherë, jo me `disabled` që vjen pas rivizatimit.
19. **Skena është një mbyllje pa asgjë të ekspozuar.** Aplikacioni nuk e lexon dhe nuk e vendos dot këndin e kamerës nga jashtë. Rrotullimi si navigim (versioni E) kërkon një ndryshim në skenë, të miratuar nga pronari.
20. **Butonat mbi skenë vendosen sipas rregullit të vetë skenës (`homeSlot`) dhe kontrollohen mbi pamje të skenës së vërtetë.** Skena vizaton edhe etiketat e veta në të njëjtën zonë.
21. **Shtresa e navigimit nuk varet nga gjendja e skenës.** Katër butonat dhe karta punojnë edhe kur skena po hapet, ka dështuar ose nuk ka 3D.
22. **Çdo gabim i vonë në faqen e lexuesit e mbyllte librin.** Pas hapjes, vetëm dështimi për të treguar përmbajtje është fatal; të tjerat vetëm regjistrohen.
23. **Vendi i leximit ruhet vetëm pasi libri është hapur, dhe vendi i hapjes nuk ruhet sërish.** Përndryshe një hapje e dështuar e mbishkruan vendin me faqen 1.
24. **epub.js: tema e re kërkon emër të ri çdo herë, dhe përqindja e saktë vjen vetëm pasi mbaron harta e vendeve.** Deri atëherë përdoret një vlerësim nga kapitulli.
25. **Pamja e parë e bibliotekës nuk e arrinte dizajnin, megjithëse kalonte çdo kontroll.** Një ekran quhet i mbaruar vetëm pasi është parë në pamje ekrani, jo kur kalon tipet dhe testet.
26. **Çdo zip pranohej si EPUB dhe pastaj nuk hapej kurrë.** Lloji i skedarit vendoset nga `mimetype` brenda zip-it, jo vetëm nga katër bajtet e para, dhe faqja e lexuesit e raporton menjëherë një EPUB që nuk hapet.
27. **Një numër i vetëm për shkronjat e EPUB-it dhe afrimin e PDF-së bënte që njëri të prishte tjetrin.** Dy gjëra që përdoruesi i ndryshon veçmas ruhen veçmas.
28. **I njëjti kod në tre dosje ndryshoi pa u vënë re (lëvizja e reduktuar niste nga vlera e kundërt te lexuesi).** Ajo që u duhet disa dosjeve shkon te `src/kontrata/`.
29. **epub.js nuk e refuzon kurrë `ready` për një libër që nuk hapet.** Vetëm ngjarja `openFailed` e tregon. Faqja e pret atë ngjarje dhe ka edhe një roje kohe, që përdoruesi të mos presë pa fund.
30. **Asgjë nga faza 0 nuk është parë në një telefon të vërtetë.** Kontrolli në shfletues pa kartë grafike jep vetëm krahasime; shpejtësia dhe prekja maten në telefonin e pronarit.
31. **EPUB-i rihapej me përqindje më të ulët (60% bëhej 40%) dhe e ruante ashtu.** Derisa epub.js ndërton hartën e vendeve, përqindja është vlerësim nga numri i kapitullit, dhe në një libër me kapituj të pabarabartë ai vlerësim largohet shumë nga e vërteta. Faqja tani merr me vete përqindjen e ruajtur dhe e zhvendos vlerësimin me diferencën, derisa të vijë vlera e saktë. Provë: një EPUB me kapitull të parë të gjatë, jo vetëm libri shembull i shkurtër.
32. **Karta "Vazhdo" tregonte librin e vjetër rreth 2 sekonda.** Lista rifreskohej vetëm kur arrihej te figura, ndërsa "Mbaro" kthen te Biblioteka. Rifreskimi bëhet tani në çdo ndërrim vendi përveç leximit, që figura (e montuar pas Bibliotekës) ta ketë gati.
33. **Dy libra me të njëjtin emër skedari dukeshin njësoj në raft.** Titulli i ri merr "(2)", "(3)" kur emri është i zënë (`titullUnik`).
34. **Një test hapte IndexedDB me versionin 1 të shkruar me dorë dhe ra kur depoja kaloi në versionin 2.** Kush hap bazën `ngjyhja` jashtë depos e hap pa numër versioni; vetëm `depo.web.ts` e mban numrin (nga gjatësia e `MIGRIMET`).
35. **Nënagjentët punuan njëkohësisht në të njëjtën dosje pune.** Funksionoi sepse secili kishte dosjet e veta dhe skedarët e testeve me emra të ndarë; `tsc` i secilit shihte gabimet e të tjerëve në mes të punës, prandaj ata raportuan vetëm gabimet e dosjes së vet. Lidhja (`App.tsx`) bëhet nga orkestruesi pasi mbarojnë të gjithë.
