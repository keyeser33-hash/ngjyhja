# Kontrata (fazat 1–10, lustrimi, përgatitja për dyqanet, aplikacioni pa menu, kontrolli i cilësisë dhe figura e plotë)

Ky skedar është burimi i së vërtetës për ndarjen e punës. Ndryshohet vetëm nga orkestruesi.

## Dosjet dhe pronarët

| Dosja | Pronari | Çfarë mban |
|---|---|---|
| `App.tsx`, `index.ts`, `app.json`, `metro.config.js`, `package.json` | orkestruesi | Hyrja, rregullimet, varësitë. Agjentët nuk instalojnë paketa; i kërkojnë te orkestruesi. |
| `src/kontrata/` | orkestruesi | Llojet e përbashkëta: mesazhet me skenën, modeli i të dhënave. Që nga lustrimi edhe `pamja/`: pjesët nga të cilat ndërtohet çdo ekran. |
| `src/bota/` | `ekranet` | Skena 3D brenda aplikacionit, ura e mesazheve, rreshti i diagnostikës. |
| `src/lexuesi/` | `lexuesi` | Hapja e PDF dhe EPUB, kalimi i faqeve, zgjedhja e një fjalie. |
| `src/te-dhenat/` | `te-dhenat` | Bosh në fazën 0. |
| `src/rafti/` | `te-dhenat` | Që nga faza 5: kërkimi dhe shkarkimi i librave falas (Gutenberg, Wikisource). |
| `src/kujtesa/` | `te-dhenat` | Që nga faza 7: kujtesa ditore me njoftime vendore. |
| `__tests__/`, `jest.config.js`, skriptet e testimit | `testuesi` | Testet dhe komanda e vetme `npm run kontroll`. |
| `assets/skena/ngjyhja-bota.html` | askush | Skena, versioni 9. Nuk ndryshohet pa po-në e pronarit. Dy ndryshime me po-në e tij: damari i artë edhe te guri (20 dhj 2026) dhe figura e plotë, pjesa 2 (22 dhj 2026). Shih rregullin 3. |
| `assets/logo/` | askush | Logoja përfundimtare. |

## Çfarë eksporton secila dosje

- `src/bota/index.ts`: `export function EkraniBota(): JSX.Element`
- `src/lexuesi/index.ts`: `export function EkraniLexuesi(): JSX.Element`

`App.tsx` i tregon të dy me një ndërrues të thjeshtë. Asnjë dosje nuk importon nga tjetra; të dyja importojnë vetëm nga `src/kontrata/`.

## Rregulla

1. Tekstet e ndërfaqes në shqip. Emrat në kod në shqip pa shkronja të veçanta.
2. Aplikacioni duhet të punojë në Android, iPhone dhe në ueb (ueb-i përdoret për kontroll në hapësirën e punës).
3. Skena futet siç është. Ura bëhet nga jashtë (skript i injektuar ose mbështjellës), jo duke ndryshuar skedarin e skenës. Dymbëdhjetë përjashtime, të gjitha me fjalën e pronarit. (a) 20 dhj 2026 (koncepti 6, mundësia "C · Te të dyja"): çdo damar ari i figurës lë edhe një damar ari te guri ku ajo rri (`stoneGold` te `stoneFull`, me të njëjtat `uSeamC`/`uSeamG`, pa të dhëna të reja nga app-i). (b) 22 dhj 2026 ("Të dyja: aplikacioni, pastaj skena"): qëndrimi i trupit, akulli me bojë të gjallë, unazat e arit mbi ujë, tri unazat e Kremtimit, idetë e para më të forta dhe pastrimi i trupit nga afër (rregullat 110–115). (c) 24 dhj 2026 ("Po, fute"): çdo pikë e mban forcën me të cilën erdhi, dhe një veprim i kryer ngjyros të dyja duart (rregulli 143). (d) 24 dhj 2026 ("vazhdo te besh permiresijme 3d sa me realistike"): trupi i vërtetë në vend të atij të llogaritur dhe uji i kthjellët (rregullat 146–150). (e) 25 dhj 2026 ("Vazhdo me rregullimet"): gishtat, fytyra, akulli dhe deti rreth figurës (rregullat 151–155). (f) 25 dhj 2026 ("po", për pikën "Skena 3D"): kristalet e akullit, mjegulla, rruga e hënës në muzg dhe guri nën ujë te forma e lehtë (rregullat 156–159). (g) 25 dhj 2026 (karta "Po, për çdo orë"): qiej të fotografuar CC0 në vend të qiellit të llogaritur, nga agimi deri në muzg (rregullat 160–164). (h) 25 dhj 2026 (karta "Po, përgatit gurin e skanuar"): një gur i skanuar CC0 në vend të gurit të llogaritur (rregullat 165–168). (i) 27 dhj 2026 ("bej plan qe ti ndertosh te gjitha ne detaje"): deti me mijëra valë, kokrriza e granitit, drita e bojës mbi gur dhe retë që lëvizin (rregullat 169–174). (j) 27 dhj 2026 (e njëjta fjalë): ari i derdhur, guri që shihet përmes ujit dhe boja në fije (rregullat 175–180). (k) 27 dhj 2026 (e njëjta fjalë): koka prej uji të kthjellët dhe rrudhat e ujit para gurit (rregullat 181–184). (l) 27 dhj 2026 (e njëjta fjalë): uji natën, shkuma te guri, boja te koka në fije dhe ari në harqe (rregullat 185–189). Burimet e skenës janë jashtë kësaj depoje (`docs/MESIMET-skena.md`): ndryshimi duhet bërë edhe atje para çdo ndërtimi të ri të skenës.
4. Çdo vend ku të çon një gjest hapet edhe me një buton të dukshëm.
5. Respektohet cilësimi i telefonit për lëvizje të reduktuar.
6. Asnjë çelës, fjalëkalim ose e dhënë personale në kod.
7. Çdo gabim dhe rregulli që mëson shkon te `docs/MESIMET.md`.

## Faza 1: figura në qendër dhe leximi

Dizajni: `docs/DIZAJNI-faza-1.md`. Llojet e reja të përbashkëta: `src/kontrata/depo.ts`, `src/kontrata/navigimi.ts`, `src/kontrata/tema.ts`.

| Dosja | Pronari | Çfarë mban në fazën 1 |
|---|---|---|
| `src/te-dhenat/` | `te-dhenat` | Depoja në pajisje: SQLite në telefon, IndexedDB në ueb. |
| `src/bota/` | `ekranet` | Faqja hyrëse me figurën në qendër. |
| `src/ekranet/` | `ekranet` | Biblioteka dhe tri vendet bosh (Sot, Thesari, Rruga). |
| `src/lexuesi/` | `lexuesi` | Faqja e leximit për një libër nga depoja. |

Çfarë eksporton secila dosje (nënshkrimet janë të detyrueshme; guaska i lidh):

- `src/te-dhenat/index.ts`: `export function hapDepon(): Promise<Depo>`
- `src/bota/index.ts`: `export function EkraniBota(p: { vazhdo: LiberNeRaft | null; kaLibra: boolean; aktiv: boolean; onShko: (a: Ana) => void; onVazhdo: (liberId: Id) => void }): JSX.Element`
- `src/ekranet/index.ts`:
  - `export function EkraniBiblioteka(p: { depo: Depo; onHap: (liberId: Id) => void; onMbrapa: () => void }): JSX.Element`
  - `export function EkraniVendi(p: { ana: 'sot' | 'thesari' | 'rruga'; vazhdo: LiberNeRaft | null; onVazhdo: (liberId: Id) => void; onMbrapa: () => void }): JSX.Element`
- `src/lexuesi/index.ts`: `export function EkraniLexuesi(p: { depo: Depo; liberId: Id; onMbyll: () => void }): JSX.Element`

Rregulla shtesë të fazës 1:

8. Asnjë dosje nuk importon nga tjetra. Depoja vjen si `prop`; llojet vijnë nga `src/kontrata/`.
9. Ngjyrat, hapësirat dhe madhësitë merren nga `src/kontrata/tema.ts`. Asnjë ngjyrë e shkruar me dorë në ekrane.
10. Çdo ekran ka gjendjet bosh, ngarkim dhe gabim. Gabimi i treguar përdoruesit është një fjali e thjeshtë shqip; detaji shkon te `console.warn`.
11. Guaska mban zonat e sigurta dhe butonin "mbrapa" të Android-it. Ekranet nuk shtojnë hapësirë për shiritat e telefonit.
12. Fshirja e një libri kërkon konfirmimin e përdoruesit në ekran. Skedari origjinal i përdoruesit nuk preket kurrë.
13. Tekstet shembull janë të shpikura; asnjë citim nga libra të vërtetë.
14. Faqja hyrëse mbetet e montuar gjatë vizitës në një vend, që skena të mos ringarkohet (që nga 1.5.0 duket mbi fletë dhe fshihet vetëm kur fleta zë gjithë ekranin); çmontohet vetëm gjatë leximit. Kur është e fshehur, ana e aplikacionit nuk mban kohëmatës dhe nuk kërkon diagnostikë. Skena dhe ura brenda saj kanë ciklin e tyre dhe nuk preken nga ky rregull. Që nga 1.23.0: guaska mban një kohëmatës të vetëm për mesnatën, vetëm kur duket figura ose Rruga, që dita e re të numërohet vetë.
15. Kush ka një fletë ose panel të hapur, e mbyll vetë me butonin "mbrapa" të Android-it (dëgjues i vetë ekranit, vetëm sa kohë fleta është hapur). Guaska merr hapin tjetër.
16. Ndihmësit e përbashkët jetojnë te `src/kontrata/ndihmese.ts` (kufizimi 0..1, përqindja, lloji i skedarit, fjalitë e përbashkëta të gabimit) dhe `src/kontrata/levizja.ts` (lëvizja e reduktuar). Asnjë dosje nuk mban kopjen e vet.
17. Një skedar pranohet si EPUB vetëm kur është zip me hyrjen e parë `mimetype` = `application/epub+zip` (`llojiNgaKoka`). Një zip i zakonshëm nuk është libër. Rregulli 201 e zbut: fusha shtesë e zip-it lejohet.
18. Depoja dhe rregulli i ruajtjes së vendit kanë teste të vetat, jo vetëm logjika e tyre.

## Faza 2: kapja e fjalive

Dizajni: `docs/DIZAJNI-faza-2.md`. Llojet e reja të përbashkëta: te `src/kontrata/depo.ts` (`IdeERe`, `IdeNeThesar`, `NumratEIdeve`, pesë metodat e reja të `Depo`), te `src/kontrata/ndihmese.ts` (`bojaNgaIdete`, `VENDET`, `IDE_NE_BOJE_PLOTE`), te `src/kontrata/navigimi.ts` (`VendiNeLiber`, `te` i leximit). `Ide` ishte te `modeli.ts` që në fazën 0 dhe nuk ndryshon.

| Dosja | Pronari | Çfarë mban në fazën 2 |
|---|---|---|
| `src/te-dhenat/` | `te-dhenat` | Tabela `idete` (SQLite, migrimi 1 → 2) dhe dyqani `idete` (IndexedDB, versioni 2), me pesë metodat e reja. |
| `src/lexuesi/` | `lexuesi` | Shiriti i kapjes, njoftimi "U kap", fleta e shënimit, lista "N ide", nënvizimi në EPUB, hapja te `te`. |
| `src/ekranet/` | `ekranet` | Ekrani i Thesarit; teksti i ri i konfirmimit në Bibliotekë. |
| `src/bota/` | `ekranet` | Figura merr `boja` dhe ia dërgon skenës. |
| `App.tsx` | orkestruesi | Numrat e ideve, Thesari në vend të vendit bosh, `te` te leximi. |

Çfarë eksporton secila dosje (ndryshimet nga faza 1):

- `src/bota/index.ts`: `EkraniBota(p: { ...si në fazën 1; boja: Boja | null })`. `null` = numrat nuk dihen ende: nuk dërgohet asgjë. Dërgon `{ t: 'boja', boja }` kur skena është gati dhe e dukshme, dhe sa herë ndryshon `boja`; me skenën e fshehur pret dhe e dërgon kur figura shfaqet sërish, që boja e re të bjerë para syve të përdoruesit.
- `src/ekranet/index.ts`: shton `export function EkraniThesari(p: { depo: Depo; onHapTe: (liberId: Id, te: VendiNeLiber) => void; onMbrapa: () => void }): JSX.Element`. `EkraniVendi` mbetet për `sot` dhe `rruga`.
- `src/lexuesi/index.ts`: `EkraniLexuesi(p: { depo: Depo; liberId: Id; te?: VendiNeLiber; onMbyll: () => void })`.
- `src/te-dhenat/index.ts`: `hapDepon()` pa ndryshim; `Depo` ka metodat e reja.

Rregulla shtesë të fazës 2:

19. Heqja e një libri nuk heq idetë e tij. Idetë hiqen vetëm një nga një, me konfirmim (përveç "Zhbëj" menjëherë pas kapjes).
20. Kapja nuk ndalet nga shënimi: ideja ruhet me prekjen e vendit; shënimi shtohet pas, nëse përdoruesi do.
21. Hapja te një ide (`te`) nuk është hap leximi: nuk e mbishkruan vendin e ruajtur (si rregulli i hapjes fillestare, mësimi 23). Që nga 1.8.0 e njëjta gjë vlen për çdo kërcim (rregulli 117). Që nga 1.23.0: hapja te një ide e sjell fjalinë në ekran edhe te PDF-ja; kur dy fjali rrinë në një faqe, hapet ajo që u zgjodh (`VendiNeLiber.ide`). Vendi i ruajtur mbetet i paprekur, edhe te një PDF me një faqe të gjatë.
22. Teksti i kapur ruhet siç e zgjodhi përdoruesi (hapësirat e bashkuara); aplikacioni nuk shpik dhe nuk shkurton fjali përveç kufirit 1000 shkronja.
23. Mesazhet e reja faqe ↔ lexues jetojnë te `src/lexuesi/logjika.ts` dhe kontrollohen në hyrje (mësimi 9).

## Faza 3: Sot

Dizajni: `docs/DIZAJNI-faza-3.md`. Plani i të gjitha fazave: `docs/PLANI.md`. Llojet e reja: `Seanca` dhe komenti i `Rikujtim` te `modeli.ts`; `IdePerRikujtim`, `RikujtimetESotme`, `QELLIMET_DITORE`, `QELLIMI_BAZE`, `SEANCA_MIN_SEKONDA` dhe gjashtë metodat e reja te `depo.ts`; `rikujtimiFillestar`, `pasRikujtimit`, `ditaVendore` te `ndihmese.ts`.

| Dosja | Pronari | Çfarë mban në fazën 3 |
|---|---|---|
| `src/te-dhenat/` | `te-dhenat` | Tabelat `rikujtimet` dhe `seancat` (migrimi 2 → 3; IndexedDB versioni 3), qëllimi ditor te `cilesimet` me çelësin `qellimi`. |
| `src/lexuesi/` | `lexuesi` | Matja e seancës, ruajtja e saj, karta e mbylljes së seancës. |
| `src/ekranet/` | `ekranet` | Ekrani Sot. `EkraniVendi` mbetet vetëm për `rruga`. |
| `src/bota/` | `ekranet` | Pika te butoni "Sot" kur ka ide për sot (që nga 1.5.0: fjalia në qiell). |
| `App.tsx` | orkestruesi | Sot me depon; `sotPret` për figurën. |

Eksportet (ndryshimet):

- `src/ekranet/index.ts`: shton `EkraniSot(p: { depo: Depo; vazhdo: LiberNeRaft | null; onVazhdo: (liberId: Id) => void; onHapTe: (liberId: Id, te: VendiNeLiber) => void; onMbrapa: () => void }): JSX.Element`.
- `src/bota/index.ts`: `EkraniBota(p: { ...faza 2; sotPret: number })`.
- `src/lexuesi/index.ts`: pa ndryshim nënshkrimi.

Rregulla shtesë të fazës 3:

24. Ditët, "sot" dhe ditët rresht llogariten gjithmonë sipas orës së telefonit (`ditaVendore`), kurrë sipas UTC.
25. Koha e leximit është vetëm koha aktive: jo kur app-i është në sfond, jo pas 5 minutash pa lëvizje. Që nga 1.8.0 edhe një prekje mbi faqe (`prekje`) është shenjë e lexuesit, jo vetëm kthimi i faqes.
26. Asnjë mesazh faji. Një ditë e humbur nis numërimin nga e para pa koment.
27. Një ide pa rresht në `rikujtimet` sillet si `rikujtimiFillestar(id, kapur)`; asnjë shkrim nuk bëhet në kohën e kapjes.

## Faza 4: Rruga

Dizajni: `docs/DIZAJNI-faza-4.md`. Llojet e reja: `PlanIRi`, `PlanNeRruge`, `GJATESIA_MAKS_VEPRIMIT` dhe shtatë metodat e reja te `depo.ts`; `afatiNga` dhe `ZgjedhjaEAfatit` te `ndihmese.ts`. `Plan` ishte te `modeli.ts` që në fazën 0.

| Dosja | Pronari | Çfarë mban në fazën 4 |
|---|---|---|
| `src/te-dhenat/` | `te-dhenat` | Tabela `planet` (migrimi 3 → 4; IndexedDB versioni 4), pa lidhje fshirjeje me idenë ose librin. |
| `src/ekranet/` | `ekranet` | Ekrani Rruga; fleta "Ktheje në veprim" (e përbashkët), e hapur nga Thesari dhe nga ideja e ditës te Sot. |
| `App.tsx` | orkestruesi | Rruga me depon; veprimet e bëra shtojnë bojë te Duart. |

Eksportet (ndryshimet):

- `src/ekranet/index.ts`: shton `EkraniRruga(p: { depo: Depo; onHapTe: (liberId: Id, te: VendiNeLiber) => void; onMbrapa: () => void }): JSX.Element`. `EkraniVendi` nuk përdoret më nga guaska.

Rregulla shtesë të fazës 4:

28. Heqja e një ideje ose e një libri nuk heq veprimet e lidhura me to.
29. Afati është gjithmonë fundi i një dite vendore (`afatiNga`). Një afat i kaluar nuk shfaqet me të kuqe dhe nuk quhet "vonesë".
30. Shënimi "U bë" ruhet me një prekje; "Si shkoi?" është gjithmonë opsionale.

## Faza 5: Libra falas

Dizajni: `docs/DIZAJNI-faza-5.md`. Llojet e reja: `src/kontrata/rafti.ts` (`LiberFalas`, `RaftiFalas`, `RAFTI_I_KURUAR`, `emriIGjuhes`); te `depo.ts`: `PrejardhjaELibrit`, `GJATESIA_MAKS_TITULLIT` dhe parametri i dytë i `shtoLiber`; te `modeli.ts`: `Liber.burimi`; te `navigimi.ts`: vendi `{ ku: 'rafti' }`.

| Dosja | Pronari | Çfarë mban në fazën 5 |
|---|---|---|
| `src/te-dhenat/` | `te-dhenat` | Kolona `libra.burimi` me indeks unik (migrimi 4 → 5; IndexedDB versioni 5); `shtoLiber` me prejardhje. |
| `src/rafti/` (e re) | `te-dhenat` | Kërkimi dhe shkarkimi (Gutendex, Gutenberg, Wikisource, WS Export). Nuk importon nga `src/ekranet/`. |
| `src/ekranet/` | `ekranet` | Ekrani "Libra falas"; rreshti "Libra falas" te Biblioteka. |
| `App.tsx` | orkestruesi | Krijon `RaftiFalas` një herë; vendi `rafti`; mbrapa nga `rafti` te Biblioteka. |

Eksportet (ndryshimet):

- `src/rafti/index.ts`: `krijoRaftinFalas(depo: Depo, o?: { fetch?: typeof fetch }): RaftiFalas`. `fetch` zëvendësohet vetëm në teste.
- `src/ekranet/index.ts`: shton `EkraniRaftiFalas(p: { depo: Depo; rafti: RaftiFalas; onLexo: (liberId: Id) => void; onMbrapa: () => void }): JSX.Element`. `EkraniBiblioteka` merr edhe `onRaftiFalas: () => void`.

Rregulla shtesë të fazës 5:

31. Rrjeti përdoret vetëm kur njeriu kërkon ose shkarkon. Asnjë thirrje në sfond, asnjë gjurmim.
32. Çdo pritje në rrjet ka kufi kohe (`KOHA_MAKS_KERKIMIT_MS`, `KOHA_MAKS_SHKARKIMIT_MS`) dhe mund të ndërpritet. Që nga 1.23.0 largimi nga ekrani ndal vetëm kërkimin; shkarkimi vazhdon (rregulli 204). `KOHA_MAKS_SHKARKIMIT_MS` është pritja e përgjigjes; pastaj numërohet heshtja (`KOHA_PA_BAJT_MS`), jo koha e plotë.
33. Asgjë nuk hyn në depo pa kaluar kufirin e madhësisë dhe kontrollin `llojiNgaKoka`; një përgjigje që s'është EPUB nuk shkruhet askund.
34. Burimi tregohet në çdo kartë te "Libra falas" ("Gutenberg", "Wikisource") dhe vetë skedari e mban (Gutenberg dhe WS Export e vendosin faqen e burimit brenda librit); teksti nuk paraqitet kurrë si i aplikacionit. Rafti i kuruar mban vetëm libra ku autori, përkthyesi dhe kushdo tjetër me fjalë brenda skedarit (hyrje, shënime) kanë vdekur para më shumë se 70 vjetësh (MESIMET 44 dhe 107). Çdo libër hyn njëkohësisht te `rafti.ts` dhe te `docs/RAFTI.md`; `__tests__/rafti-lista.test.ts` i mban bashkë.
35. Kërkesat nuk dërgojnë cookie (`credentials: 'omit'`); në telefon dërgojnë vetëm `User-Agent` të aplikacionit.

## Faza 6: Plani i zhvillimit dhe historia

Dizajni: `docs/DIZAJNI-faza-6.md`. Llojet e reja: `src/kontrata/plani.ts` (`FUSHAT`, `KodiFushes`, `Vazo`, `VazoERe`, `VazoNeFushe`, `gjendjaELibrit`, kufijtë); pesë metodat e reja te `depo.ts`; `LiberFalas.vendi` te `rafti.ts`; vendet `plani`, `fusha`, `historia` te `navigimi.ts`. `Liber.mbaruar` ishte te modeli që në fazën 0 dhe tani shkruhet.

| Dosja | Pronari | Çfarë mban në fazën 6 |
|---|---|---|
| `src/te-dhenat/` | `te-dhenat` | Tabela `vazot` (migrimi 5 → 6; IndexedDB versioni 6), pa lidhje fshirjeje me librin; `shenoTeLexuar`. |
| `src/ekranet/` | `ekranet` | Ekranet Plani, Fusha, Historia; fleta e fushës; rreshtat e rinj te Biblioteka dhe Sot. |
| `App.tsx` | orkestruesi | Vendet e reja dhe rruga mbrapa: fusha → plani → biblioteka; historia → sot. |

Eksportet (ndryshimet), te `src/ekranet/index.ts`:

- `EkraniPlani(p: { depo: Depo; rafti: RaftiFalas; onFusha: (f: KodiFushes) => void; onLexo: (liberId: Id) => void; onMbrapa: () => void })`.
- `EkraniFusha(p: { depo: Depo; rafti: RaftiFalas; fusha: KodiFushes; onLexo: (liberId: Id) => void; onMbrapa: () => void })`.
- `EkraniHistoria(p: { depo: Depo; onMbrapa: () => void })`.
- `EkraniBiblioteka` merr edhe `onPlani: () => void`; `EkraniSot` merr edhe `onHistoria: () => void`.

Rregulla shtesë të fazës 6:

36. Një libër zë një vend të vetëm në plan. Vendosja e tij diku tjetër e zhvendos, nuk e dyfishon.
37. Heqja e një libri nga rafti nuk heq vazon; heqja e një vazoje nuk heq librin. Vazoja mban edhe kopjen e "e lexuar" (`Vazo.mbaruar`), që rregullimi i raftit të mos fshijë historinë.
38. "I lexuar" e thotë vetëm lexuesi (`shenoTeLexuar`); app-i vetëm e sugjeron mbi 95%.
39. Rekomandimet thonë gjithmonë pse ("12 ide nga Mendja"); ftesat për një fushë të lënë nuk qortojnë.
40. Numrat e historisë dalin nga seancat e ruajtura dhe ditët vendore (rregulli 24); asnjë numër nuk shpiket ose rrumbullakoset lart.

## Faza 7: Gati për përdorim

Dizajni: `docs/DIZAJNI-faza-7.md`. Llojet e reja: `src/kontrata/aplikacioni.ts` (`VERSIONI_I_APLIKACIONIT`, `Preferencat`, `KujtesaDitore`, `GjendjaEKujteses`, ora e kujtesës dhe tekstet), `src/kontrata/kopja.ts` (`KopjaRezerve`, `PermbledhjaERikthimit`, `eshtePaSkedar`, `emriISkedaritTeKopjes`); pesë metodat e reja te `depo.ts` (`merrPreferencat`, `ndryshoPreferencat`, `eksporto`, `rikthe`, `vendosSkedarin`) dhe ndryshimet te `shtoLiber`, `lexoSkedarin`; `RaftiFalas.shkarkoPerseri`; vendi `cilesimet` te `navigimi.ts`. Paketat e reja (vetëm orkestruesi): `expo-notifications`, `expo-sharing`.

| Dosja | Pronari | Çfarë mban në fazën 7 |
|---|---|---|
| `src/te-dhenat/` | `te-dhenat` | Preferencat (te tabela `cilesimet`, pa migrim), eksporti, rikthimi në një transaksion, `vendosSkedarin`, libri pa skedar. |
| `src/kujtesa/` (e re) | `te-dhenat` | Njoftimet vendore: leja, kanali i Android-it, planifikimi i 14 ditëve, `sinkronizoKujtesen`. `index.web.ts` thotë vetëm `pa-mbeshtetje`. |
| `src/rafti/` | `te-dhenat` | `shkarkoPerseri`; `shkarko` i jep skedarin një libri pa skedar. |
| `src/ekranet/` | `ekranet` | Hapat e parë, Cilësimet, ruajtja dhe zgjedhja e skedarit të kopjes (`kopja.ts`, `kopja.web.ts`), libri pa skedar te Biblioteka. |
| `src/bota/` | `ekranet` | Butoni "Cilësimet" mbi figurë (që nga 1.5.0 është një nga pesë mendimet). |
| `App.tsx` | orkestruesi | Kur shfaqen hapat e parë; vendi `cilesimet`; sinkronizimi i kujtesës (hapja, kthimi përpara, pas leximit); "Vazhdo" anashkalon librat pa skedar. |

Eksportet (ndryshimet):

- `src/kujtesa/index.ts`: `krijoKujtesen(): KujtesaDitore` dhe `sinkronizoKujtesen(depo: Depo, k: KujtesaDitore, tani: Date): Promise<GjendjaEKujteses>` (lexon preferencat, qëllimin dhe seancat e sotme, pastaj thërret `planifiko`; nuk hedh kurrë).
- `src/ekranet/index.ts`: shton
  - `EkraniHapatEPare(p: { depo: Depo; kujtesa: KujtesaDitore; onLibraFalas: () => void; onBiblioteka: () => void; onMbaro: () => void; onKujtesa: () => void })`. Vetë ekrani shkruan `hapatEPare`; `onMbaro` vetëm e mbyll.
  - `EkraniCilesimet(p: { depo: Depo; kujtesa: KujtesaDitore; onKujtesa: () => void; onHapatEPare: () => void; onMbrapa: () => void })`. `onKujtesa`: preferencat ose qëllimi ndryshuan, App riplanifikon.
  - `EkraniBiblioteka` merr edhe `rafti: RaftiFalas` (për "Shkarko përsëri").
- `src/bota/index.ts`: `EkraniBota` merr edhe `onCilesimet: () => void`.

Rregulla shtesë të fazës 7:

41. Hapat e parë dhe kujtesa nuk kërkojnë leje pa e kërkuar njeriu: leja e njoftimeve kërkohet vetëm kur ndez kujtesën.
42. Rikthimi vetëm shton. Asnjë rresht që është në telefon nuk ndryshohet ose fshihet; gjithçka bëhet në një transaksion, ose asgjë. Që nga 1.23.0: një libër EPUB me të njëjtin titull dhe autor, një i vetëm në secilën anë, quhet i njëjti libër, dhe rikthimi nuk bën një të dytë. Rreshti që është në telefon nuk ndryshon, me një përjashtim: kur libri i kopjes ishte i mbaruar dhe këtu qëndron si rresht tjetër (i njëjti çelës falas ose i njëjti emër) pa shenjë dhe i pahapur, shenja plotësohet te libri dhe te vendi i tij në plan. Po të jetë hapur këtu, mbetet i palexuar dhe ruhet vetëm unaza (si te rregulli 127). Një shenjë që është këtu nuk mbishkruhet kurrë, dhe libri me të njëjtën id flet vetë.
43. Kopja nuk mban skedarë librash, shtigje të pajisjes ose preferenca. Ajo shkon vetëm aty ku e dërgon njeriu (fleta e ndarjes); aplikacioni nuk e ngarkon askund vetë.
44. Kujtesa fton, nuk qorton: një në ditë, asnjë kur qëllimi i ditës është arritur, dhe asnjë pas 14 ditësh pa e hapur aplikacionin.
45. Versioni i aplikacionit është një vend i vetëm (`VERSIONI_I_APLIKACIONIT`), i barabartë me `app.json` dhe `package.json`; numri i ndërtimit rritet vetë nga EAS (`eas.json`, `autoIncrement`).

## Faza 8: Figura e gjallë

Dizajni: `docs/DIZAJNI-faza-8.md`. Llojet e reja: `src/kontrata/figura.ts` (`GjendjaBaze`, `Castja`, `figuraNgaLeximi`, `ngjarjetEFigures`, `libriIRadhes`, kufijtë), `src/kontrata/dridhja.ts` (`dridh`); te `mesazhet.ts`: `{t:'figura'}`, `{t:'castja'}` drejt skenës dhe `{t:'guri'}` nga skena; te `aplikacioni.ts`: `Preferencat.tingulli`, `dridhjet`, `figura`; te `depo.ts`: `merrGjurmetELeximit`. Paketa e re (vetëm orkestruesi): `expo-haptics`.

| Dosja | Pronari | Çfarë mban në fazën 8 |
|---|---|---|
| `src/te-dhenat/` | `te-dhenat` | Preferencat e reja (vlerat e gabuara bien te bazat), `merrGjurmetELeximit` në të dy depot. |
| `src/bota/` | `ekranet` | Ura: urdhrat `figura` dhe `castja`, mesazhi `guri`, një rinisje e vetme për disa ndryshime, çasti që pret rinisjen. EkraniBota: kartat e pritjes dhe të kremtimit, rreshti i damarit, dridhja e kremtimit. |
| `src/ekranet/` | `ekranet` | "Guri yt" te Sot; seksioni "Figura" te Cilësimet (tingulli, dridhjet). |
| `src/lexuesi/` | `lexuesi` | Dridhja e lehtë kur kapet një fjali (kur `dridhjet` janë të ndezura). |
| `App.tsx` | orkestruesi | Gjendja e figurës nga leximi, çastet një herë, libri i radhës, guri për Sot, preferencat për figurën. |

Eksportet (ndryshimet):

- `src/bota/index.ts`: `EkraniBota` merr edhe `figura: { baza: GjendjaBaze; damare: number; tingulli: boolean } | null` (null derisa depoja përgjigjet: asgjë s'dërgohet), `ngjarja: { id: number; castja: Castja | null; damarIRi: boolean } | null`, `onNgjarja: (id: number) => void` (thirret kur ngjarja luhet), `pasKremtimit: { titulli: string; iRadhes: { liberId: Id; titulli: string } | null } | null`, `dridhjet: boolean`, `onGuri: (g: { emri: string; pershkrimi: string }) => void`.
- `src/ekranet/index.ts`: `EkraniSot` merr edhe `guri: { emri: string; pershkrimi: string } | null`.

Rregulla shtesë të fazës 8:

46. Skena nuk ndryshohet (përjashtimet te rregulli 3). Gjendjet ndizen vetëm me kontrollet e saj (`#mood` me `change`, `#sound`, që nga 1.6.0 edhe forma e saj e fshehur `#own`, rregulli 105, që nga 1.7.0 edhe `#books`, rregulli 113) dhe me çelësat e saj të ruajtjes (`ngjyhja3d.mine`, `ngjyhja3d.seams`, `ngjyhja3d.books`); çelësi `ngjyhja.bota.mood` nuk shkruhet kurrë nga app-i (rregulli 94).
47. Gjendja e figurës del nga leximi i ruajtur (`figuraNgaLeximi`), me ditët vendore; asnjë gjendje dhe asnjë fjalë nuk qorton.
48. Një çast (Frymëzim, Kremtim) luhet një herë dhe vetëm kur figura duket; çfarë ka parë figura ruhet te `Preferencat.figura` vetëm pasi figura e luan (`onNgjarja`). Pas rikthimit të një kopjeje `figura` bëhet null: asgjë e vjetër nuk luhet.
49. Tingulli është i fikur derisa njeriu ta ndezë. Dridhjet janë të lehta dhe fiken te Cilësimet.
50. Teksti që vjen nga skena është vetëm tekst: pastrohet, shkurtohet dhe shfaqet si i tillë, kurrë si HTML ose urdhër. (Fjalët e gurit nuk vijnë më nga skena që nga 1.6.0: i thotë app-i, rregulli 104.)

## Faza 9: Lustrimi dhe ndjesia
Dizajni: `docs/DIZAJNI-faza-9.md`.

| Pronari | Çfarë |
|---|---|
| orkestruesi | `src/kontrata/tema.ts` (`SHKRONJA.serif`, `serifTitull`, `serifPjerret`, `SHTYPUR`, `KALIMI`, `SHKALLA_MAKS`), `src/kontrata/levizja.ts` (`useHyrja`, `Drejtimi`), `src/kontrata/shkronjat.ts`, `App.tsx` (shkronjat para ekranit të parë, kalimet e vendeve, zbehja e figurës), `assets/bosh/figura.png` |
| ekranet | `src/ekranet/Bosh.tsx` (i ri), shtypja te çdo buton, fletët që ngjiten, ekranet bosh, shkronjat e mëdha dhe aksesueshmëria në `src/ekranet` dhe `src/bota` |
| lexuesi | Literata te faqet EPUB (`src/lexuesi/faqja/shkronjat/`, brenda faqes së ndërtuar), shtypja, fletët dhe shkronjat e mëdha te lexuesi |

Eksportet e reja:
- `src/ekranet/index.ts`: `Bosh` (props `{ titulli: string; teksti: string; veprimi?: { etiketa: string; onPress: () => void } }`).
- `EkraniThesari` merr edhe `onBiblioteka: () => void`; `EkraniRruga` merr edhe `onThesari: () => void` (rruga përpara nga ekrani bosh).

Rregullat:
51. Çdo `Pressable` merr `SHTYPUR` nën gisht.
52. Vendet hapen si fletë mbi figurë (rregulli 75; deri te 1.4.0 vinin nga ana e tyre); fletët ngjiten me `useHyrja('poshte')`; me lëvizje të reduktuar asgjë nuk lëviz.
53. Teksti ndjek shkallën e telefonit; vetëm hapësirat e fiksuara kufizohen me `SHKALLA_MAKS`; rreshtat thyhen, asgjë nuk pritet; lartësitë e rreshtave me tekst janë `minHeight`.
54. Shkronjat serif vijnë vetëm nga `SHKRONJA` (pa `fontWeight`/`fontStyle` mbi to); faqet EPUB përdorin Literata të futur në faqe, pa rrjet.
55. Një vend bosh tregon `Bosh`: figura (ose pamja e vet e vendit, `pamja`: Biblioteka tregon një shishe bosh mbi raft), një rresht i ngrohtë, një rrugë kryesore përpara; vetëm Biblioteka ka edhe një të dytë, të qetë (`tjetri`: librat falas). Kurrë faj. Që nga 1.23.0: figura e vendit bosh nuk del me shkronja të mëdha në telefon nën 900 pikë, dhe në asnjë telefon nën 600 pikë: butoni ka përparësi.
56. Faqja e leximit dërgon `gati` për një EPUB vetëm pasi shkronjat e kornizës kanë ardhur dhe vendi i ruajtur është treguar sërish (mësimi 71). Vetëm kthimi i faqes dhe kërcimi (`shko`) janë lëvizje; para tyre çdo `pozicioni` është `fillestar`.

## Faza 10: Shpejtësia dhe qëndrueshmëria
Burimi: plani "Ngjyhja: plani deri te aplikacioni i përsosur", faza 10 (matje në telefon; ndreqje vetëm ku matja tregon problem, MESIMET-skena 15).

| Pronari | Çfarë |
|---|---|
| orkestruesi | `src/kontrata/matjet.ts` (i ri: `KOHA_E_NISJES`, `shenoButonat`, `shenoSkenen`, `nderpritSkenen`, `shenoLibrin`, `merrMatjet`, `rreshtatEMatjeve`), importi i parë te `index.ts`, shënimi i butonave te `App.tsx` |
| ekranet | `src/bota/EkraniBota.tsx`: `shenoSkenen()` te `gati`, `nderpritSkenen()` kur skena dështon ose çmontohet para `gati`; "Matjet" te Cilësimet → Rreth |
| lexuesi | `shenoLibrin()` nga hapja e lexuesit deri te `gati` i faqes |

Rregullat:
57. Matjet mbahen vetëm në kujtesë, për nisjen e tanishme; asgjë nuk ruhet dhe asgjë nuk dërgohet jashtë telefonit.
58. Koha e figurës është vetëm e skenës së parë; nëse ajo ndërpritet para `gati`, nuk tregohet (një skenë e mëvonshme do numëronte kohën e kaluar gjetiu).

## Lustrimi i ekraneve (22 dhjetor 2026, versioni 1.4.0)
Dizajni: `docs/DIZAJNI-lustrimi.md` (drejtimi B, "Rafti në qendër"). Vetëm pamja dhe fjalët; të dhënat, ura me skenën dhe rrjedha e leximit nuk ndryshuan.

| Pronari | Çfarë |
|---|---|
| orkestruesi | `src/kontrata/pamja/` (i ri: `ikonat.tsx`, `pjeset.tsx`, `index.ts`), `src/kontrata/tema.ts` (`ndarese`, `shteg`, `madhesi.p`, `PERMBAJTJA_MAKS`, `NGJYRA_E_VENDIT`), `App.tsx` (`diag`, pritja e raftit) |
| ekranet | çdo ekran te `src/ekranet`; `RreshtiILibrit.tsx` dhe `logjikaEVendeve.ts` të reja; `EkraniVendi.tsx` dhe `FletaHyrese.tsx` u hoqën (s'përdoreshin më); `src/bota/EkraniBota.tsx` merr ikonat nga kompleti |
| lexuesi | kontrollet, paneli "Aa", lista e ideve, shënimi dhe mbyllja e seancës |

Ndryshime te eksportet:
- `EkraniBota` merr `diag: boolean`; `EkraniCilesimet` merr `diag: boolean` dhe `onDiag: (v: boolean) => void`. Butoni "Diagnostika" nuk është më mbi figurë.
- `src/ekranet/index.ts` nuk eksporton më `EkraniVendi`.

Rregullat:
59. Ekranet ndërtohen nga `src/kontrata/pamja/`. Një ekran mban vetëm renditjen e vet: asnjë buton, cipë, fletë apo rresht cilësimi me stil të vetin. Një pjesë e re hyn te kompleti kur e duan dy dosje; brenda një dosjeje rri si skedar i saj. Lexuesi ka të vetat për shiritat mbi faqe dhe për gjendjet e hapjes (marrin ngjyrat e temës së leximit), dhe fletët e tij (`HyrjaPoshte`), ku kreu i listës së ideve rri i ngulur.
60. Një buton `kryesor` (krem) për pamje. `horizont` është vetëm për "sot", afatet dhe ecurinë; `rrezik` vetëm për heqje, gjithmonë me një hap konfirmimi.
61. Ikonat vijnë vetëm nga `Ikona`. Asnjë shenjë teksti si ikonë (‹ › × … ✓ + −), asnjë emoji.
62. Vendi i një ideje tregohet me `PikaEBojes` dhe me emrin pranë; ngjyra vetëm nuk mjafton.
63. Hapja e një vendi tregon `Pritja` (blloqe të qeta pas 160 ms), jo rrotë. Rrota mbetet vetëm për punë pa matje që nisi përdoruesi. Çdo gabim hapjeje është `Gabimi`: një fjali dhe "Provo përsëri" (lexuesi e tregon me ngjyrat e faqes). Kur dy pjesë të një ekrani dështojnë bashkë, thuhet një herë.
64. Titujt e pjesëve janë serif (`Seksion`). Asnjë etiketë me shkronja të mëdha.
65. Matjet mbi figurë ndizen te Cilësimet → "Për provën" dhe janë të fikura në çdo nisje.
66. Një mesazh dështimi rri aty ku syri është: nën kreun e vendit, jo në fillim të një liste që rrëshqet; në një fletë me shumë zgjedhje te `fundi` i `Fleta`-s, që nuk rrëshqet.
67. Zgjedhja te `Cipa` tregohet me tonim dhe kufi, jo me krem: kremi është vetëm butoni i vetëm kryesor.
68. Një rresht që shtypet i thotë lexuesit të ekranit gjithçka që tregon (`titulli`, `nentitulli`, `vlera`), përveç kur `etiketa` e thotë më mirë. Kur pas tij është një çelës me të njëjtin emër, merr `emriTeKontrolli`.

## Përgatitja për iPhone dhe dyqanet (22 dhjetor 2026)
Çfarë është gati, si dërgohet dhe çfarë mbetet te pronari: `docs/DYQANET.md`. Versioni mbetet 1.4.0.

| Pronari | Çfarë |
|---|---|
| orkestruesi | `dyqanet/` (i ri: tekstet, politika anglisht, faqet publike, pamjet, `store.config.js`), `src/kontrata/privatesia.ts` dhe `botuesi.json`, `app.json`, `eas.json`, ikonat e iPhone |
| ekranet | `src/bota/parapergatitja.ts` (i ri), `SkenaBota.tsx`, `SkenaBota.web.tsx`, `burimi.ts`; `FletaEPolitikes.tsx` dhe rreshti "Politika e privatësisë" te Cilësimet |
| askush | `assets/skena/shkronjat.html` (tri shkronjat e skenës, OFL: `assets/skena/OFL.txt`) |

Rregullat:
69. Skena hapet vetëm përmes `pergatitSkenen` (në telefon): gjerësia e telefonit, skaj më skaj në çdo gjerësi, shkronjat nga aplikacioni dhe asnjë kërkesë në rrjet. Në ueb, që është vetëm për kontroll, `STILI_I_HOSTIT` jep vetëm pamjen skaj më skaj; shkronjat vijnë ende nga Google Fonts. Skedari i skenës nuk preket (rregulli 3). Kur skena t'i ketë vetë, ndreqja hiqet; një test e thotë.
70. Politika e privatësisë ka një burim (`src/kontrata/privatesia.ts`) dhe thotë të vërtetën e kodit. Një faqe e re që kontaktohet, një leje e re ose çdo gjë që del nga telefoni ndryshon së pari politikën (shqip dhe anglisht, bashkë me datën), pastaj kodin.
71. Tekstet e dyqaneve thonë vetëm çfarë bën aplikacioni sot. Kur një veçori hiqet ose ndryshon, ndryshon edhe `dyqanet/tekstet.js`.
72. Emri dhe kontakti i pronarit rrinë vetëm te `src/kontrata/botuesi.json`, dhe vetëm pasi i jep ai: depoja është publike. Pa to, faqet publike nuk ndërtohen dhe `store.config.js` refuzon. Telefoni dhe emaili për rishikuesin nuk shkruhen në depo.
73. Korniza e librit EPUB ka `allow-scripts` që dëgjuesit e faqes të punojnë te iPhone, prandaj `script-src` i faqes së lexuesit mban vetëm gjurmët (hash) e skripteve tona, kurrë `'unsafe-inline'`. Gjurmët i shkruan `npm run ndert-lexuesin`. Që nga 1.23.0 janë dy faqe: `lexuesi.html` (çdo libër, me pdf.js dhe dekoderat e skanimeve `jbig2.wasm` e `openjpeg.wasm`, bashkë me licencat e tyre) dhe `lexuesi-epub.html` (vetëm EPUB, pa to). Asnjëra nuk ndryshohet ose bashkohet me dorë. Një skedar i ri vetëm për PDF hyn te `PJESET` dhe te `VETEM_PDF` te `ndertimi.mjs`.

## Aplikacioni pa menu (22 dhjetor 2026, versioni 1.5.0)
Dizajni: `docs/DIZAJNI-mendimet.md` (zgjedhja e pronarit: "Mendimet dalin nga koka"). Llojet e reja: te `mesazhet.ts` `MENDIMET`, `EmriIMendimit`, `FjaliaNeQiell`, `VendiITrupit`, `HapjaNgaFigura`, urdhrat `mendimet`, `qielli`, `trupi`, `perpara`, `pusho` drejt skenës dhe `hap`, `dalja`, `drita` nga skena; te `navigimi.ts` `sot.nga`, `thesari.vendi`, `historia.nga`, `njeHapMbrapa`, `thellesia` (`DREJTIMI_I_ANES` u hoq). Asnjë paketë e re, asnjë ndryshim te të dhënat.

| Pronari | Çfarë |
|---|---|
| orkestruesi | `src/kontrata/pamja/fletaEVendit.tsx` (i ri), `App.tsx`: figura në gjithë ekranin, vendet në fletë, `ngritja` e figurës; `minutatESotme` me ndihmësit e saj te `ndihmese.ts` |
| ekranet | `src/bota/`: `uraMendimet.ts`, `logjikaEMendimeve.ts`, `VendetNeListe.tsx` (të reja), `EkraniBota.tsx` i rishkruar pa shirit, kartë dhe butona; `src/ekranet/`: `Koka.tsx` me ✕, rreshti "Sot" te Rruga, Thesari i hapur te një vend, hapi 2 i hapave të parë |

Eksportet (ndryshimet):
- `src/bota/index.ts`: `EkraniBota` me `PropsEkraniBota` të reja (`teDhenat`, `trupi`, `ideteGjithsej`, `aktiv`, `neSkene`, `mbuluar`, `ngritja`, `boja`, `figura`, `ngjarja`, `onNgjarja`, `dridhjet`, `diag`, `onGuri`, `onHap`, `onDrita`), `ngritjaEFigures`, `trupiIFigures` dhe llojet `TeDhenatEFigures`, `TrupiIFigures`, `VeprimiIFigures`, `PasKremtimit`.
- `src/ekranet/index.ts`: `Koka`; `EkraniRruga` merr `sot`, `sotPret`, `onSot`; `EkraniSot` merr `mbrapaTe`; `EkraniThesari` merr `vendi`.

Rregullat:
74. Mbi figurë nuk rri asnjë menu: as shirit, as kartë, as buton i aplikacionit. Vendet dalin nga figura; drita mbi kokë është butoni i dukshëm i gjestit (rregulli 4) dhe nuk hiqet kurrë kur mendimet janë brenda, as kur sillen fjalitë.
75. Çdo vend hapet te `FletaEVendit` me `Koka`: ✕ kthen gjithmonë te figura, shigjeta del vetëm në një vend brenda një vendi. Leximi është i vetmi ekran i plotë.
76. Biblioteka shembull, lexuesi dhe fletët e vetë skenës nuk hapen nga asnjë rrugë. Klikimet te mendimet ndalen gjithmonë para se t'i marrë skena; te emrat ndalet prekja që hap vendin (e dyta, ose e para me lëvizje të reduktuar).
77. Fjalitë, titujt dhe numrat e lexuesit hyjnë në faqen e skenës vetëm si tekst dhe vetëm në kujtesën e saj, kurrë në ruajtjen e faqes. Faqja i merr sërish pas çdo nisjeje. Ura e mendimeve ruan vetëm dy gjëra, pa asnjë fjalë: "u panë një herë" (`ngjyhja.ura.mendimet`) dhe dita me pjesën e mbushur të dritës (`ngjyhja.ura.dita`, p.sh. `2026-12-22|0.4`), që drita të vazhdojë aty ku ishte edhe pasi app-i u mbyll (1.6.0).
78. Në qiell rri më së shumti një fjali. Një qiell bosh është gjendja e zakonshme: asnjë fjali nuk shpiket për ta mbushur, asnjë nuk qorton.
79. Kur figura nuk i jep dot vendet (po ngarkohet, pa 3D, gabim, lexues ekrani), i jep lista e thjeshtë me të njëjtët emra. Askush nuk pret skenën që të lexojë.
80. Butoni mbrapa i Android-it shkon një hap drejt figurës: fleta brenda vendit, vendi, mendimet ose fjalitë që janë jashtë, dhe vetëm pastaj aplikacioni mbyllet.
81. Koha e një gjesti matet me orën e vetë ngjarjes (`e.timeStamp`), kurrë me orën e kuadrit (mësimi 98). Ajo që premtohet me fjalë gjatë gjestit dhe ajo që bën lëshimi vendosen nga i njëjti kusht.
82. Një vlerë e animuar ka një pronar në një kohë. Kur dy pjesë lëvizin të njëjtën (`y` e fletës dhe ngritja e hapave të parë), e dyta nis vetëm pasi e para ka mbaruar (`onIku`).
83. Faqja e skenës nuk vendos për telefonin: dridhjet e saj janë të heshtura (rregulli 49), kthimi nuk kalon nga historia e faqes, dhe rinisjen e bën gjithmonë app-i, edhe kur telefoni merr grafikën.

## Kontrolli i cilësisë pa menu (22 dhjetor 2026, versioni 1.5.1)
Shkronja të mëdha, lexues ekrani, ekrane të vogla, gjendje bosh dhe gabime. Asnjë paketë e re, asnjë fushë e re te të dhënat, skena 3D e paprekur.

| Pronari | Çfarë |
|---|---|
| orkestruesi | `src/kontrata/zeri.ts` (`thuaj`, `useThene`, `perqendro`, `useTheksi`) dhe `dita.ts` (`useDitaERe`), të reja; `ndihmese.ts` `shkallaPerFjalen`; `pamja/` `Pyetja`, `faqja.nenKoke`; `App.tsx`: `riplanifiko` kthen si shkoi planifikimi, `paFigure` për hapat e parë |
| ekranet | `EkraniBota` merr `onPaFigure`; `SkenaProps.onGabim` pa tekst; `EkraniHapatEPare` merr `paFigure`; `perdorCilesimet` ndan `gabimi` (nuk u ruajt) nga `mesazhi` (kujtesa) |
| lexuesi | Faqja dërgon `skaj` kur s'ka më faqe nga ajo anë, dhe e quan lexim edhe lëvizjen që bën vetë lexuesi i ekranit; karta e mbylljes tregon kur leximi nuk u ruajt |
| te-dhenat | `lexoSkedarin` (telefoni dhe uebi): skedari që mungon shënohet te libri (`SQL.HIQ_SKEDARIN`); `merrCilesimet` jep `paZgjedhur` kur pamja e faqes nuk është zgjedhur ende |
| ekranet (`src/bota/`) | `SkenaProps.fillimi`; `skriptiIFillimit` te `ura.ts` dhe `meSkriptNeKrye` te `parapergatitja.ts` |

Rregullat:
84. Çdo gjë që ndryshon pa u prekur vetë thuhet me `thuaj` nga `zeri.ts`, me të njëjtat fjalë që duken. Gabimet i thonë vetë `Gabimi` dhe `Njoftimi`; suksesin e thotë ekrani që e bëri. Përjashtim është gabimi brenda një rreshti liste (`RreshtiILibrit`, `paZe`): e thotë ekrani një herë, kur ndodh, sepse rreshti lind përsëri sa herë kthehet në pamje. As `accessibilityLiveRegion` (vetëm Android), as roli "alert" (asnjëri) nuk mjaftojnë për të dy telefonat.
85. Çdo gjë që hapet e merr lexuesin e ekranit te titulli i vet (`Koka`, `Fleta`, `Pyetja`, lexuesi), përveç kur njeriu po shkruan. Kur mbyllet një vend, lexuesi kthehet te rreshti që e hapi.
86. Ajo që rri nën një fletë është e fshehur për lexuesin e ekranit, dhe gjesti i kthimit i VoiceOver-it (`onAccessibilityEscape`) mbyll atë që është përpara.
87. Shkronjat e mëdha nuk presin fjalë. Një titull që s'e nxë fjalën e tij më të gjatë zvogëlohet aq sa duhet (`shkallaPerFjalen`); vlera e një rreshti zbret poshtë titullit nga shkalla 1,4; butonat e një ekrani mbeten brenda tij edhe te 320 pika me shkronja të dyfishta. `SHKALLA_MAKS` vetëm aty ku vendi është i ngurtë. Që nga 1.23.0: vlera zbret edhe kur gjerësia e ekranit pjesëtuar me shkallën bie nën 270.
88. Një numër që app-i nuk e di ende nuk vizatohet, as si zero. Numrat pranë vendeve të trupit dalin vetëm pasi app-i i ka thënë.
89. Një faqe që flet për sot lexohet përsëri kur app-i kthehet përpara një ditë tjetër (`useDitaERe`), pa u rihapur dhe pa humbur çfarë po shkruhet.
90. Një gabim duket pa rrëshqitur: poshtë kokës (`faqja.nenKoke`) ose te fundi i fletës (`fundi`), kurrë brenda asaj që lëviz. "Provo përsëri" rri vetëm aty ku mund të ndihmojë. Çfarë nuk u ruajt thuhet; asnjë kartë nuk mbyllet sikur u ruajt. Që nga 1.23.0: në një telefon të vogël ose me shkronja të mëdha (lartësia pjesëtuar me shkallën nën 760) njoftimi rrëshqet me faqen, dhe faqja kthehet në krye kur ai vjen.
91. Një libër të cilit i mungon skedari mbetet libër: idetë, vendi në plan dhe vendi i leximit ruhen, dhe Biblioteka ofron ta zgjedhësh ose ta shkarkosh skedarin përsëri. Shënohet pa skedar vetëm kur skedari nuk është aty, jo kur leximi i tij dështon.
92. Kur telefoni mbyll procesin e skenës, app-i e nis përsëri vetë, vetëm kur është përpara. Gabim quhet vetëm kur nuk ishte hapur kurrë ose kur ndodh dy herë brenda një minute.
93. Asnjë tekst nuk mëson një gjest që ai ekran nuk e ka: kur ekrani i parë është listë (lexues ekrani, pa 3D, figura nuk u hap), hapat e parë flasin për listën. Fjalët gjatë një gjesti ("Lësho për ta lexuar") dalin vetëm kur lëshimi e bën vërtet atë punë.
94. Gjendja e qëndrueshme e figurës ruhet te çelësi i urës (`ngjyhja.ura.baza`) dhe i jepet skenës vetëm me kontrollin e saj. Çelësi `ngjyhja.bota.mood` është zgjedhja me dorë e skenës: kur ai është i mbushur, peizazhi ngrin te ajo gjendje edhe pasi trupi shkrin. Vlera e vjetër kalohet një herë te çelësi i ri dhe hiqet.
95. Një faqe e re e skenës niset nga ajo që app-i di tashmë (`fillimi`: boja, gjendja, damarët), që figura të hapet një herë dhe jo dy. Kjo shkruhet para skriptit të skenës: te telefoni në kreun e vetë faqes (`meSkriptNeKrye`), te uebi nga faqja e app-it para se të ngrihet korniza. `injectedJavaScriptBeforeContentLoaded` nuk mjafton: te Android-i mund të vijë pasi skena ka nisur.
96. Muaji dhe pesëmbëdhjetë idetë shembull të skenës nuk numërohen kurrë: `#month` bëhet 0 sapo skripti i skenës mbaron, edhe kur një vend është hapur mbi figurë.
97. Fjalitë e skenës që numërojnë ide ("Kristal pas 17 ideve") nuk tregohen te app-i. Deri te 1.5.1 skena numëronte bojën, jo idetë; që nga 1.6.0 numrat i thotë vetë app-i, nga pikat e vërteta (rregulli 104, `rreshtiIGurit`).
98. Kur varianti i lehtë humb grafikën, faqja rinis një herë; humbja e dytë brenda një minute ia lë vendin listës.
99. Një vend i sapohapur nuk merr prekje për 350 ms (`PRITJA_E_PREKJES_MS`), që prekja e dytë e një dyshi të mos e mbyllë. Që nga 1.23.0: e njëjta pritje vlen edhe për figurën pasi mbyllet një vend, për një fletë brenda vendit (kur hapet, kalon te hapi tjetër ose mbyllet), për prekjen te doreza, për butonat e kuq, dhe për një buton që zë vendin e një tjetri ("Shkarko" dhe "Ndalo", `useRojaENderrimit`). Kur vendi ngrihet vetë për një fletë që nuk nxihet (rregulli 209), pritja nis kur ai ndalet.
100. Fjalia e qiellit nuk e prek dritën e mendimeve: zvogëlohet me hapa derisa të mbetet hapësirë, deri te një rresht i vetëm për burimin.
101. Shkronjat e librit ndjekin madhësinë e telefonit derisa njeriu të prekë vetë − ose + te një EPUB; nga ai çast vlen zgjedhja e tij. Tema dhe zmadhimi i PDF-së nuk janë zgjedhje e shkronjave (`paZgjedhur`).
102. Lëvizja që bën lexuesi i ekranit quhet lexim vetëm përtej vendit të fundit që u numërua. Kur ai rikthehet te rreshti i parë i kapitullit, vendi i ruajtur nuk lëviz; app-i merr vesh vetëm se dikush është aty. Butoni i faqes e lëviz gjithmonë; një kërcim (ide, lidhje, kapitull) vetëm kur bëhet lexim (rregulli 117). Disa hapa të madhësisë njëri pas tjetrit mbajnë të njëjtin vend.
103. Seanca i jepet depos në çast (`nisTani`), jo pak më vonë: ekrani që hapet pas librit lexon minutat e sotme menjëherë.

## Figura e plotë, pjesa 1 (22 dhjetor 2026, versioni 1.6.0)
Zgjedhja e pronarit më 22 dhj 2026: "Të dyja: aplikacioni, pastaj skena". Kjo pjesë ndryshon vetëm app-in dhe urën; skedari i skenës mbetet i paprekur. Dizajni: `docs/DIZAJNI-figura.md`. Asnjë paketë e re. Te të dhënat vetëm një fushë e re brenda `Preferencat.figura` (`veprime`), pa ndryshim të bazës.

| Pronari | Çfarë |
|---|---|
| orkestruesi | `src/kontrata/boja.ts` (i ri: `Pike`, `pikatESkenes`, `guriNgaPikat`, hapat e gurit), `figura.ts` (`krahasoFiguren`, `PamjaEFigures`, `NgjarjaEFigures`, `KrahasimiIFigures`, `PIKA_QE_BIEN`), `mesazhet.ts`, `App.tsx`: një gjendje e vetme e figurës (`KrahasimiIFigures`) |
| te-dhenat | `merrGjurmetELeximit` jep edhe vendin e çdo ideje dhe kohën e çdo veprimi të kryer |
| ekranet (`src/bota/`) | `ura.ts`: urdhrat `boja` (listë pikash), `ngjarja`, `dita`; `uraMendimet.ts`: pika që bie nga drita, drita e ditës; `EkraniBota`: pamja e fundit e parë, pastaj ngjarja, rreshti i saj në qiell |
| ekranet (`src/ekranet/`) | "Guri yt" te Sot me numrat e vërtetë (`rreshtiIGurit`) |

Mesazhet (ndryshimet): `boja` mban `pikat` (jo më 0 deri 1); `ngjarja` zëvendëson `castja`; `dita` është i ri; `guri` nga skena u hoq. U hoqën edhe `numeroIdete`, `bojaNgaIdete`, `pastroBojen`, `pershkrimiIGurit`, `onBoja`, `onGuri`.

Rregullat:
104. **Një ide është një pikë, një veprim i kryer është një pikë te Duart.** Skena merr pikat e vërteta me radhën e tyre, deri te 44 një për një; pastaj ka vend edhe për 16, që mbushen gjithnjë më rrallë (`bojaESkenes`). Boja që është parë nuk hiqet, me një përjashtim: kur skena do të tregonte një gur tjetër nga ai që ka fituar lexuesi, trupi vizatohet nga e para me përpjesëtimet e tij të vërteta. Gurin e llogarit app-i me të njëjtin rregull si skena (`guriNgaPikat` është binjaku i `earned()`), gjithmonë nga pikat e vërteta; prova `kontrata-boja.test.ts` i krahason të dy mbi skedarin e vërtetë të skenës. Kur rregulli i skenës ndryshon, ndryshon edhe binjaku.
105. **Çfarë është e re tregohet para syve, një herë, dhe ajo që bie është ajo që mbetet.** Figura hapet ashtu si e pa njeriu herën e fundit (`para`), pastaj bien pikat e reja (deri te 4, më të vjetrat janë tashmë brenda) dhe ajo bëhet si tani (`pas`). Një pikë që hyn në trup kalon nga forma e vetë skenës (`#own`), prandaj faqja nuk rinis. Kur trupi është plot, pika bie si dritë: shihet, ngre avullin dhe shkrin akullin, por nuk lë bojë që do të zhdukej herën tjetër (`mbetet: false`). E re është ajo që erdhi pas herës së fundit që u pa figura (`FiguraEPare.kur`); ajo kohë nuk kthehet kurrë pas, edhe kur kthehet ora e telefonit. Numrat përdoren kur koha nuk e di: ajo mungon, ora është prapa saj, ose ka më shumë ide se sa tregojnë kohët. Një gjë me datë në të ardhmen është në trup menjëherë dhe nuk quhet e fundit. Akulli i parë pret pikën; një figurë që u pa e shkrirë (`FiguraEPare.baza`) nuk ngrin përsëri. Kremtimi luhet pas pikave.
106. **Një ngjarje quhet e parë vetëm kur faqja thotë se nisi** (`luan`), dhe Kremtimi vetëm kur nis ai vetë: një libër a një vend i hapur më parë nuk e humb. Ajo niset pasi figura duket, është gati dhe e qetë (`PRITJA_E_NGJARJES_MS`), pa mendime a fjali jashtë, dhe pret gishtin që po rrotullon figurën. Kur aplikacioni nuk duket, asnjë ngjarje nuk nis dhe një Kremtim që i erdhi radha shtyhet. Përgjigjja vlen për ngjarjen që faqja mori, edhe kur app-i e ka krahasuar figurën përsëri ndërkohë (`ngjarjaULuajt`). Ndërsa bien pikat, `boja` dhe `figura` e re presin fundin dhe prezantimi i parë i mendimeve pret radhën. Pa lëvizje figura shkon menjëherë te `pas`. Me listë (lexues ekrani, pa 3D, figura nuk u hap) fjalët thuhen dhe shfaqen te lista, dhe ngjarja quhet e parë.
107. **Damari shtrohet vetëm kur është fituar.** Skena shton një damar sa herë që një ide bie në akull. Kur kthimi nuk ka fituar damar të ri, ura e ngre akullin para se të bjerë pika. Damarin e shtron pika e parë që mbetet; pa një të tillë ai është aty që në hapje.
108. **Drita mbi kokë mban ditën.** Bërthama rritet njëtrajtësisht me minutat e sotme, nga drita e vogël e mëngjesit te e plota; te qëllimi unaza e hollë rreth saj bëhet e artë dhe lëshon një valë. Ajo rritet nga vlera që tregoi herën e fundit të njëjtën ditë vendore. Kur shtëpia është lista, rreshti "Rruga" thotë minutat dhe qëllimi i arritur thuhet një herë me zë. Pa minuta është drita e vogël e çdo mëngjesi: kurrë qortim.
109. **Rreshti i çastit rri gjashtë sekonda në qiell** (`KOHA_E_RRESHTIT_MS`): "U ktheve..." për damarin, fjalët e vetë njeriut për veprimin e kryer kur pika e tij bie. Kur mbaron një libër, në qiell rri fjalia e tij ("E mbarove «...».") dhe asnjë rresht tjetër nuk e zë, as ai i damarit. Që nga 1.23.0: lajmet e rregullit 204 presin radhën, gjashtë sekonda secili, dhe nuk e zënë fjalinë e librit të mbaruar. Titujt në to priten te 44 shkronja, kurrë ajo që ndodhi.
## Figura e plotë, pjesa 2 (22 dhjetor 2026, versioni 1.7.0)
Zgjedhja e pronarit më 22 dhj 2026: "Të dyja: aplikacioni, pastaj skena". Kjo pjesë ndryshon skedarin e skenës (rregulli 3) dhe e lidh me leximin. Dizajni: `docs/DIZAJNI-figura.md`. Asnjë paketë e re dhe asnjë migrim: baza mbetet te versioni 6.

| Pronari | Çfarë |
|---|---|
| orkestruesi | `assets/skena/ngjyhja-bota.html` (vetëm shtesat e rregullave 110–115), `figura.ts` (`GjendjaBaze` me `perqendrim`, `PERQENDRIM_MS`, `UNAZAT_MAKS`, `PamjaEFigures.unaza`, `GjurmetELeximit.mbaruar`), `mesazhet.ts`, `kopja.ts` (`LiberIHequr`), `App.tsx` |
| te-dhenat | `merrGjurmetELeximit` jep edhe kohën kur u mbarua çdo libër; `fshiLiber` e mban mend; kopja rezervë e merr me vete |
| ekranet (`src/bota/`) | `ura.ts`: `unaza` te `figura`, te `ngjarja` dhe te `fillimi`; gjendja `reading` |

Mesazhet (ndryshimet): `figura` dhe `ngjarja.pas` mbajnë `unaza` (0 deri 40); `baza` merr edhe `perqendrim`.

Rregullat:
110. **Trupi flet me qëndrim.** Çdo gjendje e mban trupin ndryshe (`WNOD` te skena): Qetësi drejt, Përqendrim koka e ulur lehtë, Pritje i mbledhur, Frymëzim dhe Kremtim i hapur me kokën lart. Shader-i e përkul në dy vende (beli dhe qafa); duart mbeten te gjunjët. Çdo gjë që lidhet me një pikë të trupit ndjek të njëjtën përkulje: emrat, drita mbi kokë dhe pikat me `bowed` (e kundërta e `rest`), drejtimi i lëkurës me `nrmR`. Kush ndryshon një kënd e ndryshon te të treja; `skena-figura.test.ts` i krahason.
111. **Përqendrim zgjat 20 minuta pas leximit** (`PERQENDRIM_MS`), pastaj figura kthehet vetë në Qetësi. Një pauzë prej tri ditësh fiton gjithmonë mbi të.
112. **Akulli ngjyros ujin, jo bojën.** Në Pritje ftohen lëkura, guri dhe deti; asgjë në akull nuk rri mbi bojën (rregulli 153). Boja nuk humbet, vetëm pret.
113. **Një libër i mbaruar, një unazë ari mbi ujë.** Numrin e di app-i dhe e jep me `#books` (vlera, pastaj `change`) dhe me çelësin `ngjyhja3d.books`; skena ka vend për 40. Unaza e re shtrohet nga Kremtimi: skena e ndez pasi tri unazat e dritës kanë dalë nga trupi, ndërsa figura po mbaron rrotullimin. Nën borën e Pritjes unazat duken të zbehta, nuk zhduken. Deri atëherë `para.unaza` e mban numrin e vjetër. Kremtimi nuk ka avull; avulli është vetëm i idesë.
114. **Unaza mbetet edhe kur libri hiqet nga rafti.** `fshiLiber` ruan vetëm id-në, kohën kur u mbarua dhe, te një libër falas, çelësin e tij (`cilesimet`, çelësi `librat_e_hequr`), pa titull. Një libër numërohet një herë: i njëjti id ose i njëjti çelës, edhe kur shkarkohet përsëri ose kthehet nga një kopje. Librat e hequr para 1.7.0 njihen nga vendi i tyre në plan (`vazot.mbaruar`); kur ai vend hiqet, `fshiVazo` e ruan shenjën. Kopja rezervë i merr me vete te `tehequrit`, fushë jo e detyrueshme: versioni i kopjes mbetet 1, dhe një app më i vjetër e kalon pa e lexuar. Libri që është në raft flet vetë: kush e shënon si të palexuar e heq edhe unazën. Një Kremtim për një libër që nuk është më te rafti luhet, por qielli nuk thotë fjali për një libër tjetër.
115. **Ora e telefonit nuk heq dhe nuk përsërit asnjë unazë.** Një libër me kohë më të vonshme se ora e telefonit e ka unazën menjëherë dhe mbahet si i parë (`figura.parakohe`): kur i vjen koha, nuk kremtohet edhe një herë, dhe nuk e pengon Kremtimin e librit tjetër. Pas përditësimit nga një version para 1.7.0, një libër që e mban mend vetëm plani (`ngaPlani`) ka unazën, por nuk kremtohet përsëri.

**Pa lëvizje.** Kur telefoni kërkon pak lëvizje, skena shkon te gjendja menjëherë: qëndrimi, akulli, avulli, uji dhe unazat janë aty në kuadrin tjetër.

Kur një çast e rrotullon vetë figurën (Frymëzim, Kremtim), skena e kthen me fytyrë nga njeriu kur mbaron. Ajo që ka rrotulluar gishti mbetet, dhe pjesa që gishti e ktheu vetë nuk kthehet më (`turnBy`): çdo lëvizje me gisht kalon aty.

## Ngjyra e shishes (22 dhjetor 2026, versioni 1.7.1)

Zgjedhja e Andit me kartë: ngjyra e bojës te shishja e një libri tregon vendin ku libri ka dhënë më shumë ide. Më parë vinte nga radha në raft dhe nuk thoshte asgjë.

| Dosja | Çfarë jep |
|---|---|
| kontrata | `Depo.vendetELibrave()`: për çdo libër me ide, vendi me më shumë; `NGJYRA.bojePaVend` |
| ekranet (`src/ekranet/`) | `ngjyraEShishes(vendi)`, `fjaliaEBojes(vendi)`, `etiketaNeRaft(libri, vendi)` |

Rregullat:
116. **Boja e një libri ka ngjyrën e vendit ku ai ka dhënë më shumë ide.** Kur dy vende janë baras, fiton ai me idenë më të re. Libri pa ide ka bojë gri; lartësia e bojës mbetet leximi. Numërohen vetëm idetë e kapura, jo veprimet. Ngjyra vetëm nuk mjafton (rregulli 62): vendi thuhet me emër te fleta e librit dhe nga lexuesi i ekranit, si ngjyrë dhe jo si numër, sepse dy vende mund të jenë baras. Kur idetë nuk lexohen dot, boja është gri dhe nuk thuhet asgjë për to.

## Leximi para provës në telefon (23 dhjetor 2026, versioni 1.8.0)

Porosia e Andit më 23 dhj 2026 ("po"): pesë ndreqje te leximi para se të ndërtohet versioni për telefon. Skena nuk preket. Një paketë e re, `expo-keep-awake`, pa leje në telefon dhe pa të dhëna që dalin prej tij. Asnjë migrim: baza mbetet te versioni 6.

| Dosja | Çfarë jep |
|---|---|
| kontrata | `draftet.ts` (teksti i papërfunduar); `Preferencat.kapjaUMesua` |
| lexuesi | `faqja.css` dhe `faqja.js` (shtresa e tekstit te PDF-ja, kërcimet, kapitujt, prekja), `kthimi.ts`, `permbajtja.ts`, `zgjuar.ts`, `Poshte.tsx`, `FletaEPermbajtjes.tsx` |
| ekranet | Thesari, Rruga dhe `FletaEVeprimit` përdorin draftet; hapi i parë thotë si kapet një fjali |

Mesazhet: app-i pyet `permbajtja`, faqja përgjigjet me `permbajtja` (`lista`, `tani`). `shko` mban `si` (`shiko`, `shko`, `kthim`) dhe merr edhe `kapitulli` ose `perqind`. `pozicioni.kercim` thotë që vendi erdhi nga një kërcim. `prekje`: dikush preku faqen (më e shumta një herë në 10 sekonda).

Rregullat:
117. **Një kërcim nuk e humb vendin.** Kush prek një shënim të librit, një ide ose një kapitull, e ka vendin e vet të ruajtur derisa të lexojë vërtet diku tjetër: pas tri faqesh të kthyera kur vetëm shikonte (shënim, ide), pas një faqeje kur zgjodhi vetë të shkojë (kapitull, faqe, lidhje me fjalë). Deri atëherë ruhet, te seanca dhe te rafti, vendi i mëparshëm. Te rreshti i butonave nën faqe rri "Kthehu te 7%" (te PDF-ja "Kthehu te faqja 42"), më e shumta për tri faqe; ✕ do të thotë "Qëndro këtu". Ai nuk rri kurrë mbi tekst, dhe libri nuk zhvendoset kur del ose ikën: rreshti mban të njëjtën lartësi, me fjalët në më të shumtën dy rreshta. Një madhësi tjetër e shkronjave, tastiera ose një zonë leximi më e ulët nuk është faqe e kthyer: ruhet dhe shfaqet i njëjti vend. Kërcim pas kërcimi: vendi mbetet i pari. Vendin e di vetëm `kthimi.ts`; faqja thotë vetëm që ishte kërcim dhe pse. Kapitujt hapen nga rreshti nën titull (`Përmbajtja`), i cili mban edhe numrin e faqes ose përqindjen; emrat dhe radha janë të vetë librit, dhe një rresht që nuk çon askund nuk shfaqet. Që nga 1.23.0: edhe lidhjet brenda një PDF-je janë kërcime: numri i shënimit është shikim, çdo lidhje tjetër zhvendosje. Numri i faqes te një tabelë përmbajtjeje është kapitull i zgjedhur, jo shënim. Kthimi te një PDF gjen edhe sa poshtë ishte faqja. Te një PDF me një faqe të gjatë një ekran numërohet si faqe, dhe butoni thotë "Kthehu ku ishe".
118. **Çfarë po shkruhej nuk humbet nga një prekje anash.** Prekja jashtë fletës, butoni mbrapa i telefonit, "Më vonë" dhe mbyllja e librit e lënë tekstin te `draftet.ts`, për atë ide a atë veprim, derisa të ruhet, të lihet me "Anulo", ose të hiqet vetë ideja. Një fushë e zbrazur nuk është draft: kthehet teksti i ruajtur. Fleta hapet përsëri me të dhe thotë "Vazhdo ku e le. Ky tekst nuk është ruajtur ende." Draftet jetojnë vetëm sa app-i është i hapur: nuk shkruhen në bazë dhe nuk hyjnë në kopje. Njoftimi pas kapjes pret nën fletën e shënimit; koha e tij nis kur fleta mbyllet.
119. **Libri i parë mëson kapjen aty ku ndodh.** Derisa të kapet fjalia e parë, "Të preku një fjali?" me gjestin rri në një rrip të vetin nën faqe, jo mbi rreshtat e fundit. Rripi mbetet edhe kur këshilla ikën për një zgjedhje a një kapje, që faqja të mos rreshtohet nën gisht, dhe i jep kreut rreshtin që merr "1 ide"; mbyllet me ✕ ose bashkë me librin. Kur zgjidhet një fjalë, këshilla thotë çfarë mban secili vend (ngjyra vetëm nuk mjafton, rregulli 62). Ajo nuk mbulon kurrë fjalinë, dorezat e saj ose shiritin e ngjyrave: kur s'ka vend as poshtë as lart, nuk shfaqet. Kapja e parë ose ✕ e mbyll përgjithmonë (`kapjaUMesua`); kush ka tashmë ide nuk e sheh. Që nga 1.23.0: këshilla emërton butonin që shihet ("Prek «Gjithë fjalinë», pastaj zgjidh ku jeton."), ose, kur butoni nuk është, "Kur fjalia është e zgjedhur e gjitha, prek ku jeton." Kreu e mban vendin e "1 ide" që në fillim, ndaj rripi nuk i jep më rresht. Rripi bosh ikën edhe kur libri hapet përsëri me "Vazhdo leximin". Te një libër i skanuar rripi thotë pse nuk zgjidhet asgjë; mbyllja e tij nuk e shënon gjestin si të mësuar.
120. **Ekrani rri ndezur vetëm mbi një libër të hapur e përpara.** Fiket si gjithmonë pas 5 minutash pa asnjë shenjë të lexuesit (i njëjti kufi si rregulli 25), te karta e mbylljes, në sfond dhe kudo tjetër. Shenjë është një faqe e kthyer, një kapje ose një prekje mbi faqe.
121. **Shtresa e tekstit te PDF-ja ndjek rregullat e pdf.js, jo tonat.** Madhësia e çdo rreshti vjen nga `--font-height` dhe `--total-scale-factor`, dhe shtresa ka përmasat e faqes si u shkrua, edhe kur faqja është e rrotulluar. Kush përditëson `pdf.js` i krahason këto rregulla me `pdf_viewer.css` të versionit të ri. Që nga 1.23.0: kush përditëson `pdf.js` krahason edhe rojën e zgjedhjes (`endOfContent`, klasa `selecting` dhe rregulli i saj për lidhjet te `pdf.css`, funksioni `roja` te `src/lexuesi/faqja/pdf.js`) me `TextLayerBuilder` te `pdf_viewer.mjs`, dhe provon një skanim JBIG2, CCITT dhe JPEG 2000.

## Dera e librave, kopja dhe kërkimi (24 dhjetor 2026, versioni 1.9.0)

Porosia e Andit më 24 dhj 2026 ("puno me te gjitha"): kërkim te Thesari dhe dërgimi i një fjalie; kopja e Google-it, që ndalej mbi 25 MB; "Hap me" nga një aplikacion tjetër dhe titulli i vërtetë i librit. Skena nuk preket. Asnjë paketë e re, asnjë leje e re, asnjë migrim: baza mbetet te versioni 6.

| Dosja | Çfarë jep |
|---|---|
| kontrata | `mberritja.ts` (adresa e një skedari nga një aplikacion tjetër); `Depo.pranoSkedarin`, `Depo.ndryshoLibrin`, `Depo.plotesoTitujt`; `IdeNeThesar.autoriLibrit`; drafti `emri`; ikona `dergo` |
| te-dhenat | `zip.ts` dhe `titulliEpub.ts` (titulli e autori nga vetë EPUB-i, pa paketë) |
| ekranet | `MberritjaELibrit`, `FletaEEmrit`; kërkimi dhe "Dërgoje" te Thesari; "Ndrysho titullin" te Biblioteka |
| `plugins/` (orkestruesi) | `hap-me.js` me `HapMe.kt`, `kopja-e-telefonit.js`: ndryshojnë projektin e Android-it kur ndërtohet (`expo prebuild`) |

Rregullat:
122. **Kopja e Google-it nuk i merr skedarët e librave.** Android ruan deri 25 MB për aplikacion dhe mbi këtë kufi nuk ruan asgjë; një libër i rëndë i linte pa kopje edhe fjalitë. Dosja `librat` rri jashtë kopjes në internet, gjithçka tjetër hyn. Nga telefoni në telefon (Android 12 e lart) shkojnë edhe librat. Pas një rikthimi pa skedarë, libri thotë "Pa skedar" (rregulli 91), jo gabim: depoja e sheh që dosja e librave nuk ekziston kur hapet. Kush e ndryshon emrin e dosjes e ndryshon në të dy vendet; `ndertimi-android.test.ts` i krahason.
123. **Një skedar nga një aplikacion tjetër hyn nga një derë e vetme.** Android e jep si "hap" ose si "dërgo"; `HapMe.kt` e kthen në një adresë tonën, `ngjyhja://hap-me?uri=…&emri=…`, para se ta shohë React Native. Adresën tonë mund ta shkruajë vetëm ai: kur vjen nga jashtë, aplikacioni hapet si nga ikona. Nga adresa besohet vetëm `content://`, dhe emri përdoret vetëm si titull. Libri kopjohet te rafti dhe hapet menjëherë, kudo që të jetë lexuesi; i njëjti skedar (të njëjtët bajte) është i njëjti libër dhe hapet ku u la. Një EPUB që një libër "Pa skedar" e pret pas një rikthimi shkon te ai libër, jo te një i dytë: kur libri quhet ashtu si do të quhej ky skedar po të shtohej tani (titulli dhe autori, pa numrin "(2)" që vë rafti), dhe vetëm kur i shkon një libri të vetëm: nga dy vëllime me një emër nuk hamendësohet asnjë. Një libër i shtuar para 1.9.0, kur askush nuk shikonte brenda, njihet nga emri i skedarit. Kur libri u hoq në po këtë telefon dhe bajtet janë të njëjtat, gjendet si do që të quhet sot, edhe PDF-ja (`qePretGjurmen`). Përndryshe PDF-ja hyn si libër i ri, sepse thotë shumë pak për veten. Kopja e skedarit bëhet para radhës së depos: një skedar që vjen ngadalë nga rrjeti nuk ndal një ide që po ruhet. Hapat e parë presin pas një libri që e hapi një aplikacion tjetër, edhe kur aplikacioni mbyllet ndërkohë (`hapatPresin`). I njëjti libër i hapur përsëri mbi kartën e mbylljes ose mbi një gabim kthehet te faqja; një faqe e hapur mbetet si është, edhe kur u hap te një fjali. Karta e një leximi që nuk u ruajt mbetet derisa të ruhet. Një nisje që e përsërit vetë telefoni nuk e hap përsëri skedarin. Shenja "Po hapet libri…" del vetëm kur zgjat më shumë se 350 ms. Kur dështon, thuhet çfarë punon gjithsesi: ruaje në telefon dhe shtoje te Biblioteka. Kur shablloni i Expo-s ndryshon dhe shtesa nuk e gjen vendin e vet, ndërtimi ndalet me emrin e saj, nuk vazhdon pa të. Vetëm te Android; iPhone vjen me ndërtimin e tij (`docs/DYQANET.md`). Që nga 1.23.0: një skedar i kyçur ose i dëmtuar nuk kopjohet te rafti; thuhet arsyeja.
124. **Kërkimi te Thesari gjen fjalinë nga çdo fjalë që mban mend.** Shikon fjalinë, shënimin, titullin dhe autorin; duhen të gjitha fjalët, në çdo radhë; shkronja e madhe, ë, ç dhe apostrofi nuk pengojnë ("ska" dhe "s'ka" gjejnë njëra-tjetrën), as ajo që libri fsheh brenda fjalës (ﬁ e një PDF-je, vizë e padukshme). Numrat te vendet janë ata të kërkimit. Butoni mbrapa mbyll kërkimin para faqes, dhe kthimi nga libri e gjen kërkimin si u la. "Dërgoje" hap listën e vetë telefonit: shkojnë fjalia, autori dhe titulli, kurrë shënimi. Te data shfaqet viti kur nuk është ky.
125. **Një libër quhet si quhet, jo si skedari.** Titulli dhe autori lexohen nga vetë EPUB-i kur shtohet; kur mungojnë, mbetet emri i skedarit, i pastruar. PDF-ja mban emrin e skedarit: titujt brenda saj janë shpesh mbetje të programit që e bëri. "Ndrysho titullin" te fleta e librit vlen për çdo libër dhe fiton gjithmonë. Librat e shtuar para 1.9.0 marrin emrin e vërtetë një herë, në heshtje, vetëm kur emri i tyre është ende ai i skedarit dhe autori mungon. Një libër që atëherë ishte pa skedar e merr kur i kthehet skedari, nëse quhet ende shkronjë për shkronjë si ai skedar. Emri i ri shkon edhe te vendi i librit në plan. Që nga 1.23.0: vizat e emrit të skedarit bëhen hapësira vetëm kur emri nuk ka asnjë hapësirë të vetën.

## Çfarë mungonte ende (24 dhjetor 2026, versioni 1.10.0)

Porosia e Andit më 24 dhj 2026 ("Bej ato qe mundesh ti"): gjetjet e mbetura nga rishikimi i 23 dhjetorit që s'duan as telefon, as vendim të tij. Asnjë paketë e re, asnjë leje e re, asnjë migrim: baza mbetet te versioni 6. Jashtë mbetën kërkimi me OPDS te Gutenberg-u dhe përkthimi me Claude (vendimet e tij).

| Dosja | Çfarë jep |
|---|---|
| kontrata | `porcioni.ts`, `gabimet.ts`, `pamja/Mburoja.tsx`; `TitulliIHequr` te kopja; `hequr` dhe `neRaft`; `Depo.ndryshoIden`, `zevendesoSkedarin`, `titulliNeSkedar`; `CilesimetLeximit.pritAnet`; `Preferencat.kopjaMeVone`, `porcioni`; drafti `ideja`; `biblioteka.shto`, `cilesimet.nga` |
| te-dhenat | emrat e librave të hequr, kthimi i librit me id-në e vet, `gabimet.ts` (`krijoRegjistrin`), `ruajtja.ts` (`bazaPerRuajtje`), kopja para përditësimit, mesazhi për telefonin plot |
| lexuesi | "Prit anët" te PDF-ja, pamja e vetë librit te EPUB-i, "Gjithë fjalinë", "Shiko pikën te figura" |
| ekranet | rreshti për kopjen, "Ndrysho" te Thesari, "Për këtë javë" te Rruga, porcioni dhe "Zhbëj" te Sot, librat pas një rikthimi, lista e gabimeve |
| skena | boja që vetëm shtohet, të dyja duart (`assets/skena/ngjyhja-bota.html`, me po-në e Andit më 24 dhj 2026) |
| bota | fjala e gurit, e unazave dhe e damarit; fjalia e parë te qielli; lista kur figura prishet |

Rregullat:
126. **Fjalia e mban emrin e librit të vet.** Kur një libër hiqet nga rafti, titulli, autori dhe lloji i tij mbeten bashkë me fjalitë dhe veprimet që lanë (`cilesimet`, çelësi `titujt_e_hequr`), sa kohë ka të paktën një të tillë; kur iku e fundit, ikën edhe emri. Kudo ku libri përmendet thuhet emri i tij, dhe te Thesari "jo më në raft"; "Hap te libri" nuk del, sepse s'ka çfarë të hapet (`neRaft`). "Libër i hequr nga rafti" mbetet vetëm për librat e hequr para 1.10.0. Kërkimi e gjen fjalinë edhe nga ky emër. Emrat hyjnë te kopja (`titujtEHequr`) dhe një version më i vjetër i kalon pa i prekur. Unazat mbeten siç ishin: vetëm id-ja dhe koha, pa titull (rregulli 114). Që nga 1.23.0: emri mbahet edhe sa kohë libri ka një vend në plan, dhe ikën bashkë me të.
127. **I njëjti libër i shtuar përsëri është i njëjti libër.** Kur kthehet i njëjti libër falas (`burimi`) ose i njëjti skedar (gjurma SHA-256), ai merr id-në e vet të vjetër: fjalitë, veprimet, koha e leximit dhe vendi në plan lidhen vetë, dhe "Hap te libri" punon përsëri. Leximi nis nga fillimi dhe libri nuk quhet i mbaruar; unaza e tij mbetet një. Një skedar tjetër është një libër tjetër, edhe me të njëjtin titull. E njëjta gjë vlen edhe kur libri kthehet nga një kopje: emri që ka këtu fiton mbi atë të kopjes. Një libër falas i mbaruar dhe i hequr pa asnjë fjali e gjen id-në te unaza e vet (`idEMbaruar`). Që nga 1.23.0: dy përjashtime për skedarin tjetër: rikthimi nga një kopje (rregulli 42) dhe titulli "për më vonë" te e njëjta fushë (rregulli 208).
128. **Dikush duhet ta thotë se puna nuk ka kopje, por një herë dhe me qetësi.** Në krye të Thesarit del një rresht kur ka 20 ide a më shumë dhe asnjë kopje, ose kur kopja e fundit është më e vjetër se 30 ditë dhe që atëherë ka ide të reja. Hap Cilësimet te kopja, dhe butoni mbrapa kthehet te Thesari. ✕ e mbyll për 30 ditë (`kopjaMeVone`). Nuk del gjatë kërkimit, nuk del te një vend i vetëm i trupit, dhe nuk thotë kurrë se diçka humbi. Te Cilësimet kopja rri para figurës. Skedari nga i cili u rikthye telefoni është vetë një kopje: data e tij bëhet "kopja e fundit" kur çdo fjali e telefonit është brenda tij ose u kap pas tij (`kopjaPasRikthimit`). Që nga 1.23.0: një datë kopjeje që ende nuk ka ardhur vjen nga një orë e gabuar: thuhet se data nuk dihet, kurrë se s'ka kopje.
129. **Pas kapjes, rruga të çon te pika.** Kur leximi kapi të paktën një ide dhe libri nuk u hap nga figura, karta e mbylljes ka edhe "Shiko pikën te figura". Fjalia e parë fare e sjell kartën edhe pas një leximi nën një minutë; më pas karta del si gjithmonë, nga një minutë e lart. Te pika e parë fare, qielli thotë "Fjalia jote u bë pikë te Zemra."; kur leximi i parë kapi disa fjali njëherësh, "Fjalitë e tua u bënë pika te figura." Që nga 1.23.0: karta ka "E mbarova" (nga 95%), "Mbyll librin", "Shiko pikën te figura" dhe "Vazhdo leximin"; vetëm "Mbyll librin" është krem.
130. **Pamja e librit është e librit.** Te EPUB-i mbeten kursivi, titujt, strofat, qendërzimi dhe hapësirat që vuri vetë libri. Shkronja, madhësia, ngjyrat, anët dhe rreshtimi majtas i tekstit të rrjedhshëm janë tonat. Asgjë nga interneti: stilet e librit lexohen nga vetë skedari, pastrohen dhe futen te kapitulli si tekst, para se libri të ndahet në faqe; shkronjat e tij të ngulitura nuk merren. Madhësitë që libri i jep me numra janë pjesë e madhësisë që zgjedh lexuesi, dhe nuk shumëzohen kur rrinë njëra brenda tjetrës; një lartësi e caktuar është vetëm më e pakta; një stil për shtyp nuk vlen në ekran; çfarë libri e fsheh nga syri mbetet e fshehur; dhe asnjë libër nuk e ndalon dot zgjedhjen e një fjalie.
131. **Te PDF-ja teksti mund ta mbushë ekranin.** "Hiq anët e bardha" (deri te 1.22.0 "Prit anët"; çelësi i ruajtur mbetet `pritAnet`) te paneli Aa heq anët e bardha: çdo faqe matet nga ajo që është vërtet e shtypur mbi të (tekst, vizatim, skanim), libri zmadhohet me një masë të vetme, dhe çdo faqe nis te ana e vet. Asgjë e shtypur nuk pritet: një faqe me diçka më të gjerë zmadhohet më pak, dhe një skanim me anë të errëta mbetet si është. Rrëshqitja anash kthen faqen si zakonisht. Në kujtesë rri vetëm faqja që sheh dhe tjetra që u mat, sepse një skanim zë rreth 35 MB për faqe. Zmadhimi me dorë vlen mbi të dhe e mban vendin anash kur kthehet faqja. Që nga 1.23.0: prerja vlen edhe lart: çdo faqe nis te rreshti i parë i shtypur.
132. **Një fjali kapet e tëra me një prekje.** Kur zgjedhja është më e shkurtër se fjalia ku ndodhet, shiriti i kapjes ka "Gjithë fjalinë"; prekja e zgjat zgjedhjen deri te fillimi dhe te fundi i fjalisë, dhe lexuesi e sheh para se të zgjedhë vendin. Edhe kur fjalia vazhdon te faqja tjetër. Kush do vetëm fjalën e kap siç e zgjodhi. Që nga 1.23.0: një fjalë e ndarë në fund të rreshtit bashkohet edhe pa "Gjithë fjalinë". Një zgjedhje mbi 1000 shkronja pritet te një fjalë e plotë, dhe shiriti e thotë.
133. **Një fjali e kapur gabim ndreqet, nuk kapet përsëri.** "Ndrysho fjalinë" te Thesari ndryshon tekstin dhe vendin; data, shënimi, rikujtimi dhe veprimet mbeten. Boja e figurës kalon te vendi i ri pa rënë përsëri si pikë. Që nga 1.23.0: vendi ndryshohet edhe te lexuesi, nga ⋯ te "Idetë e këtij libri"; fjalët vetëm te Thesari. E njëjta fjali e zgjedhur përsëri nuk dyfishohet: te i njëjti vend thuhet "Është tashmë te …", te një vend tjetër "Kaloi te …", dhe "Zhbëj" e kthen ku ishte.
134. **Sot kërkon pesë, jo shtatëdhjetë.** Rikujtimi i ditës është më e shumta pesë ide (`porcioni.ts`); të tjerat presin pa u përmendur si borxh. Pas të pestës thuhet "Mjafton për sot", dhe "Edhe pak" jep edhe pesë. Rreshti te Rruga dhe fjalia e qiellit numërojnë me të njëjtën masë: kur porcioni mbaroi, asnjëri nuk thotë se diçka pret. Që nga 1.23.0: të parat janë ato me "Përsërite".
135. **Një përgjigje e gabuar te Sot zhbëhet.** "Zhbëj" rri pesë sekonda dhe e kthen idenë siç ishte, edhe te porcioni. Pas të katërtës "E mbaj mend" thuhet "E mësove. Fjalia mbetet te Thesari." Lexuesi i ekranit e dëgjon përgjigjen e ruajtur, butonin dhe idenë tjetër në një njoftim të vetëm. Që nga 1.23.0: përgjigjja thotë kur kthehet fjalia ("Kthehet nesër."); "Zhbëj" rri te rreshti i titullit, me vend të ruajtur që në fillim, dhe nuk rri pranë gabimit të një përgjigjeje tjetër.
136. **Veprimet e javës shihen të parat.** Te Rruga, "Për këtë javë" mban veprimet e hapura me afat deri të dielën, bashkë me ato që afati u kaloi; pastaj gurët me veprime të hapura para gurëve të mbyllur. Asnjë e kuqe dhe asnjë "vonesë" (rregulli 29). Që nga 1.23.0: radha: sot dhe ditët që vijnë, pastaj të kaluarat, më e fundit e para. Guri i parë hapet vetë vetëm kur kjo listë është bosh.
137. **Pas një rikthimi librat kthehen shpejt dhe pa ngatërresa.** Biblioteka ofron "Shkarko përsëri librat falas" për të gjithë bashkë, një nga një, dhe ndalet kur ta duash. Libri që po shkarkohet nuk hiqet dot ndërkohë, dhe libri që po hiqet nuk shkarkohet: asnjë nuk kthehet vetë në raft. Kur skedari që zgjodhe e quan veten ndryshe nga libri, kjo thuhet me qetësi dhe skedari ndërrohet me një prekje (`zevendesoSkedarin`); vendi ku ishe mbetet. Ky shkarkim i grupit, dhe "Shkarko përsëri" te fleta e një libri, ndalen kur mbyllet Biblioteka; rregulli 204 vlen për shkarkimet e tjera.
138. **Kur baza nuk hapet, puna nuk mbetet brenda.** Pas dështimit të dytë del "Ruaj skedarin e të dhënave": një `.zip` me bazën siç është, bashkë me skedarët anësorë pa të cilët një shkrim i ndërprerë nuk mbyllet dot, për ta ruajtur diku. Para se baza të kalojë në një version të ri, telefoni mban një kopje të saj anash, një të vetme, dhe e fshin pas 30 ditësh me hapje të shëndosha. Kjo kopje nuk hyn te kopja e Google-it (`plugins/kopja-e-telefonit.js`). Kur kopja anash dështon, përditësimi vazhdon. Që nga 1.23.0: baza që nuk hapet thuhet edhe në qiell, mbi çdo fjali tjetër, me "Provo përsëri".
139. **Një gabim në vizatim mbyll vetëm vendin e vet.** Çdo vend, figura dhe gjithë aplikacioni kanë `Mburoja`: thuhet çfarë ndodhi dhe "Provo përsëri"; figura kalon te lista e vendeve; kur bie gjithçka, ofrohet edhe "Ruaj një kopje". 20 gabimet e fundit shënohen në telefon, jashtë bazës, vetëm çfarë i takon kodit: kurrë një fjali, një titull a një shteg skedari (`pastroMesazhin`: nga vendi ku nis një shteg a një adresë, hiqet gjithë pjesa që mbetet). Bashkë me fjalinë tonë mbahet edhe çfarë tha vetë sistemi (`detaji`). Shihen te "Për provën" dhe dërgohen vetëm kur ti prek "Dërgo listën".
140. **Unazat, damari dhe guri thonë çfarë janë.** Një prekje te guri ose te uji i jep një rresht nën këmbë: sa libra janë unazat, çfarë i duhet gurit, dhe me prekjen e dytë, çfarë është damari. Rreshti të çon te Sot ose te Historia, dhe butoni mbrapa kthehet te figura. Vetëm kristali vjen me numër; ngjyra dhe diamanti duan edhe baraspeshë, ndaj rreshti nuk premton një pikë të caktuar. Nga 40 unaza e lart nuk thuhet sa libra janë. Numri i librave të lexuar te Historia është numri i unazave të plota, edhe me librat që u hoqën nga rafti (`mbaruarTeHequr`). Te Sot, "Guri yt" thotë edhe pas pikës së 44-t sa pika mungojnë dhe te cili vend. Që nga 1.23.0: nën 44 pika "Guri yt" nuk numëron mbrapsht: thotë sa duhen dhe sa ke.
141. **"Shto librin tim" e shton librin.** Nga hapi i fundit hapet menjëherë lista e skedarëve të telefonit, një herë; dhe njoftimi "u shtua në raft" ka "Lexo".
142. **Kur telefoni është plot, fajin nuk e ka libri.** Një kopje ose një shkrim që dështon pa vend të lirë thotë sa duhet liruar. Asnjë libër nuk quhet i dëmtuar për këtë.
143. **Boja vetëm shtohet.** Idetë e para janë më të forta në një trup të kthjellët (`spec` te skena, nga numri i vet i pikës), dhe asnjë ide e re nuk i zbeh ato që ishin. Një pikë te Duart zbret nëpër të dy krahët dhe ngjyros të dyja duart; numërohet një (skena ka vend për 128 gjysma, app-i i jep më e shumta 60 pika).

## Pamja e figurës (24 dhjetor 2026, versioni 1.11.0)

Fjalët e Andit, 24 dhj 2026: "nuk i kam gjendjet dhe modifikimet qe mund te bejme tek figura". Skena nuk preket, asnjë paketë, leje apo migrim i ri. Dizajni: `docs/DIZAJNI-pamja.md`.

| Dosja | Çfarë jep |
|---|---|
| kontrata | `pamjaEZgjedhur.ts` (gjendjet, lëndët dhe dritat që zgjidhen; `pamjaEVlefshme`, `rreshtiIPamjes`); `Preferencat.pamja`; vendi `pamja` |
| bota | `ura.ts`: mesazhi `gjendja` (vetëm ura dhe ekrani, si `ari`); `lenda` ndërron pa rinisje; `EkraniBota` merr `pamja` dhe `gjendja` |
| ekranet | `EkraniPamja`, `logjikaEPamjes.ts`; rreshti i parë te Cilësimet |
| `assets/pamja/` (orkestruesi) | një foto e skenës për çdo gjendje dhe çdo lëndë |

Rregullat:
144. **Çfarë di skena, zgjidhet nga aplikacioni.** Gjendja, lënda dhe ora zgjidhen te "Pamja e figurës", me figurën sipër në pamje. Emrat dhe çelësat janë ata të skenës; një provë i krahason me vetë skenën. Zgjedhja e parë e çdo rreshti ia lë leximit ose diellit, dhe ajo është gjendja e fillimit.
145. **Leximi fiton mbi zgjedhjen.** Gjendja e zgjedhur me dorë nuk ruhet askund dhe mbaron kur hapet një libër ose kur te figura bie diçka e re; pikat bien mbi figurën siç e la leximi, ndaj asnjë damar ari nuk vjen nga një akull i zgjedhur. Lënda dhe ora ruhen te preferencat. Lënda e zgjedhur nuk ndryshon gurin e fituar: ai mbetet aty kur kthehet "Sipas leximit".

## Trupi i vërtetë (25 dhjetor 2026, versioni 1.12.0)

Fjalët e Andit, 24 dhj 2026: "e dua realistike" dhe "vazhdo te besh permiresijme 3d sa me realistike". Ndryshimi i katërt i skenës. Asnjë paketë, leje apo migrim i ri. Dizajni: `docs/DIZAJNI-trupi.md`.

| Dosja | Çfarë jep |
|---|---|
| `assets/skena/` | trupi i vërtetë (`BODY`, dy figura WebP brenda faqes), uji i kthjellët (`veil`, `seaBehind`), trupi i vjetër si zëvendësues |
| bota | `uraMendimet.ts`: drita mbi kokë dhe pika zbresin me 10 njësi, sepse koka e re e mban bojën më lart |
| `assets/pamja/` | fotot e vogla nga figura e re |

Rregullat:
146. **Trupi vjen nga të dhëna, dhe thuhet nga cilat.** Forma është një trup njeriu nga paketa `anny` (kodi Apache 2.0, të dhënat e trupit CC0), i ulur dhe i kthyer në largësi pa Blender. Burimi, licenca dhe shuma sha256 rrinë te komenti `THE BODY` pranë të dhënave; kush e ndërron trupin i ndërron të tria. Të dyja figurat bashkë mbeten nën 215 000 bajt.
147. **Uji është i kthjellët.** Deti, valët dhe guri duken përmes trupit, pak të zhvendosura; koka është më e dendur, që fytyra të lexohet. Drita vjen nga qielli i orës: ditën deti, në muzg rozi i qiellit. Natën ndriçon boja, dhe hëna lë një vijë të hollë te skajet. Vala dhe guri duken te trupi; te koka hyn vetëm drita e qiellit, që mjekra të mos mbajë pamje të përmbysura. Asnjë model tjetër nuk ndryshohet nga kjo: qelqi, gurët e çmuar dhe lëndët e ngurta e kanë rrugën e vet.
148. **Një vëllim, tri gjuhë.** Trupi rri në një vëllim që ngushtohet drejt kokës dhe ka më shumë shtresa te duart, këmbët dhe koka (`GL_VOL`). E njëjta formulë është te shader-i, te `bodyD` (era) dhe te skripti që e përgatit; `skena-figura.test.ts` i krahason. Kush ndryshon njërën ndryshon të tria.
149. **Pa trup nuk ka bosh.** Asgjë nuk vizatohet para se të jetë gati trupi i vërtetë ose zëvendësuesi. Kur figurat nuk lexohen brenda 6 sekondave, ose kur shfletuesi i kthen me zhurmë (mbrojtja e privatësisë; `like` krahason mesataren dhe skajet), del trupi i vjetër i llogaritur, me të gjitha gjendjet.
150. **Boja e Kokës rri mbi vetulla.** Fytyra mbetet ujë i kthjellët nga çdo anë dhe në çdo qëndrim. Krahu nuk e tregon ngjyrën e gjoksit që ka pas; te trupi boja varet në mes, me ujë të pastër deri te lëkura. Qafa e re është më e gjatë, ndaj kokën e ulin kënde më të vogla (`WNOD`: Përqendrim .3, Pritje .38).

## Pikat e dobëta të figurës (25 dhjetor 2026, versioni 1.13.0)

Fjalët e Andit, 25 dhj 2026: "Vazhdo me rregullimet". Ndryshimi i pestë i skenës. Asnjë paketë, leje apo migrim i ri. Dizajni: `docs/DIZAJNI-trupi.md`, pjesa "1.13.0".

| Dosja | Çfarë jep |
|---|---|
| `assets/skena/` | gishtat (`FINE`), drita e fytyrës (`veil`), akulli (`flaws`, `beads`), deti dhe guri nën ujë, yjet |
| `assets/pamja/` | fotot e vogla nga skena e re |

Rregullat:
151. **Gishtat kanë vëllimin e tyre.** Rrjeta e trupit është më e trashë se hapësira mes dy gishtave, ndaj duart dhe këmbët rrinë edhe në katër kuti të vogla (`FINE`, një figurë WebP nën 75 000 bajt). Kutitë matën të njëjtin trup si `BODY`: kush ndërron trupin i ribën të dyja. Pa atë figurë trupi mbetet i vërteti, vetëm me duar më të buta. Versioni i lehtë nuk e pyet.
152. **Fytyra lexohet në çdo orë.** Ditën e ndriçon qielli përballë saj; natën e ndriçon boja e Kokës, nga sipër ballit. Boja nuk zbret nën vetulla, dhe valëzat e lëkurës mbeten të vogla te fytyra. Drita e saj vjen nga boja: pa ide te Koka, fytyra mbetet me dritën e hënës.
153. **Akulli duket akull dhe nuk e fsheh kurrë bojën.** Pa njolla të errëta. E tregojnë faqe të gjera e të buta, shkëlqime të imëta, një mjegull e zbehtë ku trupi është i trashë dhe jo mbi bojë, tri çarje të gjata, dy vargje flluskash dhe brymë vetëm ku do të binte bora; fytyra mbetet pa to. Koka lë dritë të kalojë si trupi: e dendur duket kapuç plastik. Bryma rri e ftohtë në ngjyrë edhe në dritë të ngrohtë, që gjymtyrët të mos duken lëkurë njeriu.
154. **Deti nuk ka rrjetë.** Valëzat vijnë nga zhurma që ka skena, jo nga pak sinusoida: një sinusoidë e pjerrët vetëm vizaton pëlhurë me vija. Valët që duken përmes trupit janë të njëjtat (`seaBehind`). Guri nën ujë nuk ka buzë poshtë, humbet me thellësinë. Hënën si disk e sheh vetëm syri; deti ka vetëm shkëlqimet e saj.
155. **Një pikë drite është e rrumbullakët dhe jo më e vogël se piksela.** Yjet, pluhuri dhe shkëlqimet marrin madhësinë nga piksela e ekranit; më të voglat zbehen, nuk zvogëlohen. Kalimi i fundit, që zbut skajet, i lë të paprekura.

## Shkëlqimet, mjegulla dhe hëna (25 dhjetor 2026, versioni 1.14.0)

Fjala e Andit, 25 dhj 2026: "po", për pikën "Skena 3D". Ndryshimi i gjashtë i skenës. Asnjë paketë, leje apo migrim i ri. Dizajni: `docs/DIZAJNI-trupi.md`, pjesa "1.14.0".

Rregullat:
156. **Shkëlqimi i akullit është kristal, jo njollë.** Një pikë e vogël, e kthyer në drejtimin e vet bashkë me trupin, që ndizet kur drita dhe syri bien në vijë. Kur piksela është e trashë, pika hapet dhe zbehet aq sa u hap; kur nuk e nxë më qeliza e vet, shuhet. Versioni i lehtë nuk i ka.
157. **Mjegulla lexohet në nëntë thellësi te skena e plotë, në katër te e lehta.** Më pak, me zhvendosje nga piksela në pikselë, shtyp një rrjetë pikash mbi gurin dhe borën. Dendësia është e njëjta te të dyja.
158. **Rruga e hënës nuk ka anë të drejta.** Larg e thyejnë njollat e erës, afër e përbëjnë shkëlqimet; në muzg duket, por më e zbehtë se natën. As mjegulla mbi det nuk ka vija: ngjyra e bregut përhapet anash (`HZ`).
159. **Edhe te forma e lehtë guri humbet me thellësinë.** I njëjti shpat nën ujë dhe e njëjta pasqyrë që zbehet si te skena e plotë. Shkuma nis aty ku shihet guri.

## Qiejt e fotografuar (25 dhjetor 2026, versioni 1.15.0)

Fjala e Andit, 25 dhj 2026: "Po, për çdo orë", me kusht që t'i shohë para se të hyjnë. Ndryshimi i shtatë i skenës. Asnjë paketë, leje, migrim apo kërkesë në rrjet: fotografitë janë brenda faqes. Dizajni dhe burimet: `docs/DIZAJNI-trupi.md`, pjesa "1.15.0"; `docs/MESIMET-skena.md`.

160. **Qielli është fotografi, nata është e llogaritur.** Pesë qiej (`QIEJT`): agim, mëngjes, ditë, mbrëmje, muzg. Kur dielli zbret nën rreth 10 gradë nën horizont, fotografia zbehet deri në zero: yjet, hëna me fazën e vërtetë dhe retë e holla të natës mbeten të skenës. Mjegulla nuk ka qiell.
161. **Një qiell i vetëm në pjesën më të madhe të kohës.** Lartësia e diellit zgjedh cilin (`qiejt`); mes dy qiejve kalohet butë dhe shkurt, dhe brenda çdo qielli ndryshon vetëm ndriçimi.
162. **Drita vjen nga ajo që shihet.** Ngjyra sipër dhe te horizonti, vendi i diellit dhe rruga e tij mbi ujë merren nga fotografia. Ku fotografia nuk ka disk dielli, një shkëlqim i butë tregon nga vjen drita. Hëna dhe yjet rrinë pas reve të errëta.
163. **Pa fotografi skena punon si më parë.** Derisa të hapet figura, ose kur nuk hapet, mbetet qielli i llogaritur bashkë me dritën e tij (`qiejtTani`). Forma e lehtë mban gjithmonë qiellin e llogaritur.
164. **Vetëm CC0, me burimin të shkruar.** Emri, autorët, licenca dhe data rrinë te faqja pranë të dhënave dhe te `docs/MESIMET-skena.md`. Të gjithë qiejt bashkë rrinë nën 260 000 shkronja.
165. **Guri është skanim, me rezervën e llogaritur.** Forma e plotë e skenës vizaton një gur të vërtetë të skanuar (`SCAN`): formën, buzët dhe ngjyrën e merr nga skanimi, ndërsa bora, rëra, lagështia, hija dhe ari shtohen nga skena si më parë. Nëse të dhënat nuk hapen, dhe te forma e lehtë, mbetet guri i llogaritur.
166. **Guri i shërben figurës.** Sipër është i rrafshët ku ajo ulet. Asnjë cep nuk shkon më larg se 0,8 nga qendra, që guri të mos pritet nga ekrani i telefonit, dhe asnjë anë nuk futet nën gjunjët.
167. **Anët mbeten siç u thyen.** Forma e anës vjen nga skanimi dhe nuk zbutet; vetëm nën ujë guri zgjerohet drejt fundit. Ana njihet nga lartësia, jo vetëm nga pjerrësia (`topn`): pa këtë, buza e ujit bëhet me dhëmbë. Relievi i imët lexohet nga skanimi, kurrë nga ngjyra.
168. **Vetëm CC0, i zgjedhur nga pronari.** Emri, autorët dhe licenca rrinë te faqja pranë të dhënave dhe te `docs/MESIMET-skena.md`. Të dhënat e gurit rrinë nën 260 000 shkronja.

## Deti i vërtetë dhe hollësitë (27 dhjetor 2026, versioni 1.17.0)

Fjala e Andit, 27 dhj 2026: "bej plan qe ti ndertosh te gjitha ne detaje". Ndryshimi i nëntë i skenës. Asnjë paketë, leje, migrim, kërkesë në rrjet apo skedar i jashtëm: gjithçka llogaritet te faqja. Dizajni: `docs/DIZAJNI-trupi.md`, pjesa "1.17.0".

169. **Deti është një shumë valësh, jo një vizatim.** Forma e plotë mbledh rreth 5 470 valë me transformim Fourier (`seaMake`, `seaStep`): dallga e gjatë dhe ajo e erës te një rrjet, rrudhat te tjetri. Çdo valë ecën me shpejtësinë që i jep gjatësia e saj. Dy drejtime kryqëzohen, që kreshtat të mos rreshtohen.
170. **Deti llogaritet kur shihet.** Jo më shumë se tridhjetë herë në sekondë, dhe fare kur figura rri mbi tokë. Me "lëvizje e pakësuar" rri i palëvizur.
171. **Syri nuk sheh shpinën e valës.** Një pjerrësi që shikon larg nga syri kthehet drejt tij para se të pasqyrojë; pa këtë çdo kreshtë del me një vijë të hollë të ndritshme.
172. **Shkumë vetëm te guri.** Dallga është sa një pëllëmbë e nuk thyhet në det të hapur. Fija e shkumës te guri është e këputur, kurrë një vijë e plotë rreth tij.
173. **Boja ndriçon gurin.** Në errësirë guri merr ngjyrën e mendimeve pranë tij; ditën jo. Ku lëkura prek gurin nuk hyn dritë qielli.
174. **Retë e fotografuara rrëshqasin ngadalë.** Pothuaj aspak te horizonti dhe më shumë sipër; me "lëvizje e pakësuar" rrinë. Forma e lehtë e skenës mban detin, gurin dhe qiellin e vet, si më parë.

## Ari, uji i trupit dhe boja (27 dhjetor 2026, versioni 1.19.0)

E njëjta fjalë e Andit, 27 dhj 2026. Ndryshimi i dhjetë i skenës. Asnjë paketë, leje, migrim, kërkesë në rrjet apo skedar i jashtëm. Versioni 1.18.0 i takon punës paralele të aplikacionit. Dizajni: `docs/DIZAJNI-trupi.md`, pjesa "1.19.0".

175. **Ari ka trup.** Te figura dhe te guri vija del pak mbi sipërfaqe, me gjerësi që ndryshon, pasqyron qiellin dhe ka anash hijen e çarjes. Te guri këputet vende-vende. Vendi dhe rritja e vijave mbeten nga `SEAMS` dhe `GSC`.
176. **Përmes ujit shihet guri i vërtetë.** `stoneLite` lexon ngjyrën e skanimit, jo një gri të njëtrajtshme; në agim dhe muzg merr të njëjtën dritë si guri pranë.
177. **Lëkura e ujit ka rrudha të vogla,** por kurrë te fytyra dhe kurrë te akulli.
178. **Deti pas trupit është më i butë se deti pranë tij.** Pjerrësitë zbuten dhe horizonti i pasqyruar nuk këputet (`seaBehind`): përndryshe brenda trupit dalin njolla me kontur.
179. **Boja është në fije dhe palosje, diku e lirë dhe diku e tërhequr.** Kurrë një rrjetë me vrima të barabarta. Lëviz ngadalë: format nuk ndërrohen brenda pak sekondash. Te akulli mbetet si më parë; te koka shih rregullin 188.
180. **Forma e lehtë mban arin, gurin dhe bojën e vet.** Vetëm drita e ulët te buza e ujit është e përbashkët.

## Koka dhe uji para gurit (27 dhjetor 2026, versioni 1.20.0)

E njëjta fjalë e Andit, 27 dhj 2026. Ndryshimi i njëmbëdhjetë i skenës. Asnjë paketë, leje, migrim, kërkesë në rrjet apo skedar i jashtëm. Dizajni: `docs/DIZAJNI-trupi.md`, pjesa "1.20.0".

181. **Koka është prej të njëjtit ujë si trupi.** Deti shihet pas saj. Tiparet i mbajnë shkëlqimi te balli, hunda dhe buzët dhe hija te qepallat, jo një ngjyrë e mbyllur.
182. **Shkëlqimi i fytyrës vjen nga qielli i orës,** pra ndryshon ngjyrë me të dhe natën dobësohet. Vlen vetëm kur lënda është ujë; akulli dhe lëndët e tjera mbeten si ishin.
183. **Uji para gurit vizatohet nga rrudhat e veta:** thellësi e errët e kthjellët poshtë dhe qielli mbi pjerrësitë. Kurrë njolla ngjyre pa sipërfaqe.
184. **Forcimi vlen vetëm pranë syrit dhe me shikim nga lart** (`nd`), që deti larg të mbetet si në 1.17.0.

## Uji natën, bregu i gurit, boja te koka dhe harqet e arit (27 dhjetor 2026, versioni 1.22.0)

E njëjta fjalë e Andit, 27 dhj 2026. Ndryshimi i dymbëdhjetë i skenës. Asnjë paketë, leje, migrim, kërkesë në rrjet apo skedar i jashtëm. Versioni 1.21.0 i takon punës paralele të aplikacionit. Dizajni: `docs/DIZAJNI-trupi.md`, pjesa "1.22.0".

185. **Pranë syrit pasqyrimi i qiellit ka buzë:** këtu qiell, atje thellësi. Rrudhat janë të imëta dhe të mprehta vetëm te `nd`.
186. **Natën uji para gurit mban pak dritë hëne dhe pak qiell.** Kurrë i zi, por kurrë aq i ndritshëm sa të duket borë; masa rritet vetëm me këndin e pjerrët.
187. **Ku guri prek ujin** guri është i lagur me brez të pabarabartë, uji pranë tij errësohet dhe ditën mban një dantellë shkume. Në dritë të ulët shkuma tërhiqet te një fije e hollë, sepse përndryshe duket si zhavorr.
188. **Boja te koka zbret në fije** dhe nuk mbaron me vijë te vetullat; sytë mbeten të kthjellët.
189. **Një vijë ari te guri nuk mbyllet kurrë në rreth:** hapet vetëm nga njëra anë dhe hollohet në të dy skajet. Vendi dhe rritja mbeten nga `SEAMS` dhe `GSC`.

## Aplikacioni jashtë skenës, kontrolli i plotë (27 dhjetor 2026, versioni 1.23.0)

Fjala e Andit, 27 dhj 2026: "bej plan qe ti ndertosh te gjitha ne detaje". Njëmbëdhjetë kontrollues ecën nëpër çdo ekran dhe një i dytë provoi çdo gjetje. Asnjë paketë, leje apo shërbim i ri; baza mbetet user_version 6. Dizajni dhe lista: `docs/DIZAJNI-1-23-0.md`.

200. **Një libër ka një përqindje.** `nePerqind` pret gjithmonë poshtë: rafti, fusha, figura, Sot dhe lexuesi thonë të njëjtin numër, dhe 100% shihet vetëm në fund. Te librat e Project Gutenberg fundi është faqja e fundit para licencës; te çdo libër tjetër faqja e fundit e skedarit. Asnjë faqe para saj nuk thotë 100%, dhe karta e mbylljes thotë të njëjtin numër si koka.
201. **Lloji i skedarit** (zbut rregullin 17). `%PDF` kërkohet te 1024 bajtët e parë. Te EPUB-i hyrja e parë mbetet `mimetype` e pakompresuar, por pas emrit lejohet fusha shtesë e zip-it. Një zip që mban brenda një PDF nuk është libër.
202. **Leximi mbi mesnatë u takon të dyja ditëve.** `ndajSeancen` e ndan seancën sipas orës; shuma mbetet e seancës. Një pjesë nën 20 sekonda nuk bën ditë më vete. Sot, Historia, Rruga dhe kujtesa e përdorin të gjitha.
203. **Dita e një afati** pyetet me `ditaEAfatit`, kurrë me çastin e ruajtur: në Greqi afati i bërë në Shqipëri mbetet i së njëjtës ditë. "Këtë javë" e zgjedhur të dielën mbaron të dielën tjetër.
204. **Shkarkimi vazhdon kur largohesh** (plotëson rregullat 31 dhe 32). Ai që e nisi lexuesi mbaron sa kohë aplikacioni është hapur; e ndal vetëm "Ndalo". Një prekje e dytë i bashkohet atij që po ecën. Ajo që mbaron pasi vendi u mbyll (një shkarkim, një libër i shtuar) thuhet te figura me një rresht (`LajmiPerFiguren`), edhe kur dështon.
205. **Kthimi nga libri e gjen vendin siç u la** (plotëson rregullin 124): Thesari te fjalia që e hapi, Rruga te guri i hapur, Libra falas te kërkimi dhe rezultatet, pa pyetur sërish rrjetin. Mbahet vetëm në kujtesë dhe harrohet kur largohesh ndryshe. Rruga mban edhe radhën, shenjat e sapo vëna dhe fjalitë e hapura; një kërkim te Libra falas mbahet edhe kur nuk kishte marrë përgjigje.
206. **Libri pa skedar të çon te fleta e tij.** Lexuesi që nuk gjen skedarin ofron "Hap Bibliotekën", dhe Biblioteka e hap vetë fletën e atij libri.
207. **Butoni + e njeh librin** (zgjeron rregullin 123). Përdor `pranoSkedarin`: skedari shkon te libri që po e pret, i njëjti skedar është i njëjti libër, dhe ekrani thotë cilat nga të tria ndodhi. PDF-ja nuk hamendësohet.
208. **Titulli për më vonë takohet me librin e vet.** Kur libri vendoset në atë fushë me të njëjtin titull dhe autor (ose pa autor), dhe vetëm një vazo përputhet, ai merr vazon ekzistuese. Me dorë: "Zgjidh librin nga rafti" (`lidhVazon`). Një libër i hequr që ka vend në plan e mban emrin, si ai me fjali (rregulli 126).
209. **Fleta e vogël shihet e tëra.** Ajo që nuk nxihet në gjysmën e ekranit e hap vendin e plotë, një herë, sapo shfaqet. Rruga e daljes ("Anulo", "Mbyll") rri te `fundi`, jashtë asaj që rrëshqet. Çdo hap i ri i fletës nis nga kreu (`hapi`). Butoni që heq diçka nuk dëgjon prekje në 350 ms e para. Te një fletë me fushë, me tastierën lart, fusha shihet e tëra: ajo që vetëm sqaron kalon nën të (`mbiTastiere.tsx`). Sot hapet i plotë kur pret një ide dhe ekrani është i ulët ose fjalia e gjatë.
210. **Vendi bosh të çon te libri, jo te një vend tjetër bosh.** Pa asnjë fjali, Rruga dhe Thesari ofrojnë librin në dorë, ose Bibliotekën kur s'ka libër të nisur.
211. **Hapat e parë njohin atë që kthehet.** Kush ka një kopje e gjen rrugën te hapi i fundit ("Kam një kopje"); të hapura përsëri nga Cilësimet, hapat mbarojnë me "Mbyll", pa pyetjen për librin e parë.
