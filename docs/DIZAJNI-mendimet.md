# Dizajni: mendimet dalin nga koka (aplikacioni pa menu, versioni 1.5.0)

Burimi: kërkesa e pronarit më 22 dhj 2026 ("te aplikacioni mund të heqim menutë dhe gjithçka tjetër, duke qenë se të gjitha vijnë nga figura?") dhe zgjedhja e tij po atë ditë, me kartë, mes tri versioneve të prekshme: "Mendimet dalin nga koka". Dy të tjerat: "Trupi është menuja" dhe "Një botë me katër anë" (kërkonte ndryshim në skenë). Zëvendëson shiritin, kartën "Vazhdo" dhe butonat mbi figurë (`DIZAJNI-versioni-A.md`, `DIZAJNI-lustrimi.md`).

## Ekrani i figurës

- **Në qetësi:** vetëm figura, një dritë e vogël mbi kokë dhe, kur ka çfarë të thuhet, një fjali në qiell. Asnjë shirit, kartë, orë apo ingranazh.
- **Rrëshqitje lart, ose prekje te drita:** dalin pesë mendimet, me emrat e aplikacionit: Rruga, Biblioteka, libri që po lexon (me përqindjen), Thesari, Cilësimet. Nën emër rri një numër që ia vlen ("12 nga 20 min", "3 libra", "14 ide"), kurrë një shpjegim. Pas rreth 7 sekondash pa prekje fundosen vetë (kështu e ka skena); me tastierë ose lexues ekrani rrinë.
- **Rrëshqitje e gjatë lart (mbi 26% të ekranit) dhe një çast ndalesë:** libri del përpara me fjalën "Lësho për ta lexuar". Lëshimi e hap. Fjala del vetëm kur gishti ngadalësohet ose ndalet, ndaj lëshimi bën gjithmonë atë që thotë fjala. Një gjuajtje e shpejtë, sado e gjatë, nxjerr vetëm mendimet; një rrëshqitje që po rrotullon figurën vetëm e rrotullon. Me lëvizje të reduktuar libri nuk del përpara, prandaj fjala shkruhet poshtë.
- **Prekje te trupi:** fjalitë e lexuesit nga ai vend sillen rreth figurës; poshtë del "2 fjali te Zemra. Hapi te Thesari". Prekja e dytë te i njëjti emër, ose te rreshti poshtë, hap Thesarin vetëm me ato fjali. Duart me vetëm veprime të bëra hapin Rrugën. Një vend bosh e thotë me fjalë dhe nuk hap asgjë.
- **Fjalia në qiell**, sipas rëndësisë: damari i ri (5 sekonda), libri i mbaruar me të radhës, ideja e ditës (hap Sot), pas një pauze "Boja nuk humbet, vetëm pret.", rafti bosh, asnjë libër i nisur. Në një ditë pa ide qielli është bosh, dhe kjo është gjendja e zakonshme.
- **Hera e parë:** mendimet dalin vetë një herë, me rreshtin "Rrëshqit lart kur do vendet. Drita mbi kokë bën të njëjtën gjë." Një prekje para tyre vetëm i shtyn.
- **Orë të ndryshme të qiellit:** shkronjat kanë një dritë të butë me ngjyrën e qiellit; rreshti poshtë është gjithmonë i çelët, sepse uji nën këmbë është i errët në çdo orë.

## Vendet

- Çdo vend hapet si fletë nga poshtë, me figurën e gjallë mbi të. Fleta hapet në gjysmë; doreza, ose tërheqja lart, e bën të plotë. Dy përjashtime (1.23.0): Sot me një ide që pret, kur ekrani është i ulët ose fjalia e gjatë, dhe një vend ku hapet një fletë që nuk nxihet në gjysmë.
- Kthimi te figura: prek figurën, tërhiq fletën poshtë, ✕ lart djathtas, ose butoni mbrapa i Android-it. Shigjeta del vetëm në një vend brenda një vendi (Plani te Biblioteka, Sot te Rruga).
- Sot nuk është mendim: hapet nga fjalia në qiell dhe është rreshti i parë te Rruga.
- Leximi mbetet në ekran të plotë, siç ishte.
- Biblioteka e ka dy lëvizje larg (mendimet, pastaj prekja), sepse vendin e parë e zë libri që po lexon.

## Kur figura nuk i jep dot

Lista e thjeshtë e pesë vendeve, me librin të parë, del: ndërsa skena ngarkohet më gjatë se 0,7 s, te telefoni pa 3D, kur skena s'u hap ("Provo përsëri" lart) dhe kur është ndezur lexuesi i ekranit. Lista del vetëm te figura: nën hapat e parë dhe në shiritin mbi një vend rri një figurë e qetë, kurrë gjysma e një liste. Kur telefoni ia merr skenës grafikën, app-i e hap sërish vetë; herën e dytë brenda një dite, në variantin e lehtë. Me lëvizje të reduktuar punojnë drita, prekja e trupit (hap menjëherë) dhe fletët pa animacion.

## Si lidhet pa prekur skenën

`src/bota/uraMendimet.ts` futet në faqe si ura tjetër dhe përdor vetëm çka skena ka tashmë: gjestin e saj "vetëm ti në ekran" (`ArrowUp` / `ArrowDown`), mendimet (`.obj`), emrat e trupit (`.tag`), fjalitë që sillen (`.word`). Ndërron emrat e tyre, ndal klikimet para se t'i marrë skena dhe dërgon `hap`. Skena mbante një bibliotekë shembull (Seneka, Epikteti) që hapej nga i njëjti gjest në versionin 1.4.0; tani nuk hapet nga asnjë rrugë.

## Nga vijnë zgjedhjet

Shembujt nga Mobbin, siç iu treguan pronarit te faqja me tri versionet: Natural AI i vë gjërat rreth një drite në qendër (kështu dalin mendimet nga koka); TIDE lë një fjali të vetme në qiell (këtu është ideja që ka kapur vetë lexuesi); Slopes e mban botën 3D sipër fletës që hap (kështu figura nuk largohet). Tolan dhe Grok e mbushin ekranin me një figurë, por lënë mbi të të paktën shtatë butona.

## Mbetet për telefonin

Kufiri 26%, shpejtësia 0,9 pikë në milisekondë dhe ndalesa 110 ms janë vendosur në shfletues me gisht të simuluar; ndjesia e tyre vendoset në telefon (`provat/prova-1-5-0-android.md`).
