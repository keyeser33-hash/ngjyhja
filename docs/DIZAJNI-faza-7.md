# Dizajni i fazës 7: Gati për përdorim

Burimi: `docs/PLANI.md` (faza 7: "hapat e parë, kopja rezervë dhe eksporti, kujtesa ditore, versioni 1.0.0") dhe përmbledhja e pronarit ("aplikacion personal leximi, me qëllim kryesor të më motivojë të lexoj"; figura në qendër me katër pikat e bojës). Kjo fazë nuk shton ide të reja në koncept: e bën atë që ekziston të sigurt për përdorim çdo ditë, edhe kur ndërron telefon.

## Parimi
Njeriu që e hap për herë të parë kupton në një minutë çfarë është figura dhe ku të shkojë. Puna e tij (idetë, veprimet, historia) nuk humbet kurrë: ruhet në një skedar që e mban vetë. Kujtesa fton, nuk bezdis.

## Hapat e parë
Shfaqen një herë, mbi figurë (figura duket pas tyre), kur depoja s'ka asnjë libër dhe hapat s'janë parë kurrë. Kush ka tashmë libra (përditësim nga një ndërtim i vjetër) nuk i sheh: shënohen si të parë pa zhurmë. Hapen sërish nga Cilësimet → "Hapat e parë".

Një panel i errët e i tejdukshëm në gjysmën e poshtme, me pikat e hapit (1/4) dhe "Kapërce" lart djathtas në çdo hap:

1. **Kjo figurë je ti.** "Kur një fjali të prek, mbaj shtypur një fjalë të saj, prek «Gjithë fjalinë» dhe zgjidh ku jeton: Koka (qetësia), Zemra (bukuria), Barku (disiplina), Duart (çfarë zbaton). Me muaj, figura bëhet portreti i mendjes sate." Katër pikat me ngjyrat e tyre. Butoni "Vazhdo".
2. **Katër vende rreth saj.** Një kryq i vogël: Përpara **Sot** (ideja e ditës dhe seanca e leximit), Majtas **Thesari** (fjalitë që ke kapur), Pas **Rruga** (çfarë zbaton), Djathtas **Biblioteka** (librat e tu). "Prek emrin e një vendi rreth figurës për ta hapur." Butoni "Vazhdo".
3. **Pak çdo ditë.** Qëllimi ditor me çipet e `QELLIMET_DITORE` (i zgjedhur ai i ruajtur, 20 min si fillim). Poshtë: "Më kujto çdo ditë në 20:00" me ndërprerës dhe orën me − / + (15 min); një prekje mbi orën hap 24 orët. Leja e njoftimeve kërkohet vetëm kur njeriu ndez ndërprerësin. E refuzuar: "S’ka problem. Mund ta ndezësh më vonë te Cilësimet." Në ueb rreshti s'shfaqet. Butoni "Vazhdo".
4. **Libri i parë.** Tri rrugë: **Libra falas** (rafti i kuruar), **Shto librin tim** (Biblioteka, ku është "Shto libër"), **Më vonë** (figura). Secila i mbyll hapat. Që nga 1.23.0 ka edhe "Kam një kopje", që hap Cilësimet te "Rikthe nga një kopje"; të hapura përsëri nga Cilësimet, hapat janë tre dhe mbarojnë me "Mbyll". Paneli mund të zërë deri 88% të ekranit në telefona të vegjël ose me shkronja të mëdha, dhe ka një shigjetë kur poshtë ka më shumë.

Hapat shënohen si të parë (`hapatEPare` = tani) kur mbaron hapi 4 ose prek "Kapërce". Butoni mbrapa i Android-it në hapat 2–4 kthen një hap; në hapin 1 i mbyll si "Kapërce".

## Cilësimet
Butoni i vogël "Cilësimet" (tekst i zbehtë si "Diagnostika", 44 pt, lart majtas mbi figurë; "Diagnostika" mbetet lart djathtas) → ekrani Cilësimet; mbrapa te figura. Skena nuk preket: butoni është sipër saj, si butonat e tjerë.

- **Qëllimi ditor**: çipet e `QELLIMET_DITORE`. Ndryshimi rillogarit kujtesën (sot mund të jetë arritur tashmë).
- **Kujtesa ditore**: ndërprerësi, ora me − / + (`levizOren`) ose nga lista e 24 orëve, dhe një fjali që thotë çfarë ndodh: "Çdo ditë rreth orës 20:00. Kur e ke arritur qëllimin e ditës, s'të kujton." Kur telefoni s'e lejon: "Njoftimet janë të fikura për Ngjyhjen" + "Hap cilësimet e telefonit" (`Linking.openSettings`). Në ueb: "Kujtesa punon vetëm në telefon."
- **Kopja rezervë**:
  - "Ruaj një kopje": krijon `ngjyhja-kopje-2026-12-06.json` dhe hap fletën e ndarjes së telefonit (Drive, email, Skedarët). Në ueb shkarkohet. Poshtë: "Kopja e fundit: 6 dhj" (me vitin kur nuk është ky) ose "Ende pa kopje".
  - Shpjegimi, gjithmonë i dukshëm: "Kopja mban listën e librave, idetë, veprimet, planin dhe historinë. Vetë skedarët nuk hyjnë: i shton përsëri, ose i shkarkon përsëri kur janë falas. As qëllimi i ditës, kujtesa dhe pamja nuk hyjnë: i vendos përsëri."
  - "Rikthe nga një kopje": së pari një fletë konfirmimi: "Rikthimi shton vetëm çfarë mungon. Asgjë që ke tani nuk ndryshohet dhe nuk fshihet." [Zgjidh skedarin] [Anulo]. Pastaj përmbledhja: "U shtuan 3 libra, 41 ide, 6 veprime, 28 seanca, 2 vazo." dhe, kur ka, "2 libra janë pa skedar: hapi te Biblioteka për t'i shtuar." Gabimet thuhen thjesht ("Ky skedar nuk është kopje e Ngjyhjes. Emri i kopjes nis zakonisht me «ngjyhja-kopje».").
- **Rreth**: "Ngjyhja 1.0.0"; "Të dhënat e tua ruhen në këtë telefon dhe, nëse e ke ndezur, te kopja që bën vetë telefoni (Google ose iCloud). Aplikacioni lidhet me internetin vetëm kur kërkon ose shkarkon një libër falas."; butoni "Hapat e parë".

## Kujtesa ditore
- Njoftim vendor, pa shërbyes dhe pa llogari. Planifikohen 14 ditët e ardhshme (`DITE_KUJTESE_PERPARA`), një në ditë në orën e zgjedhur, dhe riplanifikohen sa herë aplikacioni vjen përpara dhe pas çdo leximi. Kështu: kur e ke arritur qëllimin e sotëm, kujtesa e sotme hiqet; kur s'e hap aplikacionin dy javë, kujtesat ndalen vetë.
- Teksti ndërrohet nga dita (`TEKSTET_E_KUJTESES`), titulli "Ngjyhja". Kur aplikacioni është hapur, njoftimi nuk del si banderolë.
- Android: kanali "Kujtesa ditore" (rëndësi e zakonshme, pa tingull të veçantë), ikona e bardhë `assets/notification-icon.png`.

## Libri pa skedar (pas rikthimit)
- Te Biblioteka shishja e tij duket e zbehtë me "Pa skedar" poshtë titullit. Prekja hap fletën e veprimeve me: **Zgjidh skedarin** (i njëjti lloj, PDF ose EPUB), **Shkarko përsëri** (vetëm për librat falas), dhe veprimet e zakonshme. Lexuesi nuk hapet pa skedar.
- "Vazhdo" te figura anashkalon librat pa skedar.
- Nëse megjithatë hapet nga një vend tjetër (Sot, Thesari, Plani), lexuesi tregon mesazhin e depos dhe "Kthehu".

## Jashtë kësaj faze
Sinkronizimi në re (Supabase); kopja automatike në sfond; eksporti i ideve si tekst për t'u lexuar; fshirja e të gjitha të dhënave (kërkon vendimin e pronarit).
