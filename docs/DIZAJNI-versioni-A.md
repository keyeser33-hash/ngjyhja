# Dizajni: Ngjyhja jote, e përmirësuar, versioni A

> Që nga 1.5.0 ky ekran nuk ekziston më: shih `docs/DIZAJNI-mendimet.md`.

Burimi: zgjedhja e pronarit më 20 dhj 2026 (koncepti 6, versioni "A · Karta mbi shiritin", kanavaca "Ngjyhja · pesë konceptet", faqja "Nr. 6 · tri versionet").

- Figura (skena 3D, e pandryshuar) zë gjithë hapësirën mbi shirit. Skena e vendos vetë figurën sipas lartësisë së saj (`homeSlot`).
- Katër vendet (Sot, Thesari, Rruga, Biblioteka) nuk rrinë më mbi figurë: janë në një shirit poshtë, me ikonë dhe emër. Pika e Sot mbetet kur ka ide për sot. Shiriti punon në çdo gjendje të skenës (mësimi 21).
- Karta "Vazhdo" rri mbi shirit: mbititulli, titulli, shiriti i përqindjes dhe butoni "Lexo" (ose "Hap" kur të çon te Biblioteka). Tekstet e Pritjes dhe Kremtimit (faza 8) mbeten si ishin; rreshti i damarit të ri del mbi kartë.
- Lart: dita në një pilulë xhami, "Diagn." dhe "Cilësimet".
- Ikonat vizatohen me pamje të thjeshta (aplikacioni s'ka paketë ikonash).
- Mbetet për pronarin: buza krem rreth 8 px që skena ka rreth vetes (margin i faqes). Heqja prek pamjen e skenës.
- `gjeometria.ts` nuk përdoret më nga ekrani; mbetet me testet e veta derisa të vendoset ta heqim.

## Lustrimi i shiritit dhe i kartës (20 dhj 2026)

Burimi: skica "A · Karta mbi shiritin" dhe 20 ekrane nga Mobbin (Spotify, Apple Books, Calm, SoundCloud, Speechify, Matter): karta e "vazhdo"-s rri afër shiritit, ka titullin vetëm, dhe përparimin si vijë e hollë me numrin anash.

- Ikonat e shiritit janë ato të skicës (diell me rreze, gur i çmuar me faqe, rrugë me pika mes dy rrathëve, dy libra dhe një i pjerrët), të vizatuara me vija të holla nga pamje të vogla, pa paketë të re amtare (mësimi 17).
- "Cilësimet" është buton i rrumbullakët me ingranazh, si te skica; "Diagn." mbetet me tekst, se lista e provave në telefon e kërkon me emër.
- Karta: mbititulli "Vazhdo aty ku e le"; titulli pa përqindje; përqindja ("38%") del e vogël në fund të vijës së leximit. Butoni thotë "Lexo" kur hap librin, "Hap" kur të çon te Biblioteka, "Shto" kur rafti është bosh. Lexuesi i ekranit e thotë përqindjen një herë (më parë dy herë).
- Kur ndryshon ç'thotë karta ndërsa figura duket (p.sh. pas një libri të mbaruar), karta e re ngjitet butë 8 px brenda 240 ms. Me lëvizje të reduktuar, dhe kur figura s'duket, del menjëherë.
- Shiriti ka ngjyrën e natës së guaskës (`NGJYRA.nate`), që nën të, te zona e sigurt e telefonit, të mos dalë një rrip më i çelët.
- Pa ndryshuar: rreshti i damarit të ri mbi kartë, skena, tekstet e Pritjes dhe Kremtimit, data te pilula (vetëm dita e javës: data e plotë s'hyn në 360 px bashkë me "Diagn.").
