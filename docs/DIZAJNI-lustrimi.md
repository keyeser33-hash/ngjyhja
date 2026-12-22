# Lustrimi i ekraneve: drejtimi B, "Rafti në qendër" (22 dhjetor 2026)

Gjithë vendet rreth figurës u sollën në nivelin e ekranit të parë (koncepti 6). Shembujt u morën te Mobbin (Apple Books, Matter, Fable, Headway, Insight Timer, stoic., Avec, Ladder, Headspace, Patreon); tri drejtimet e vizatuara janë te `provat/web/lustrimi-drejtimet/`.

## Drejtimi
- **Teza.** Ngjyhja është një raft shishesh me bojë në një dhomë nate: libri dhe fjalia flasin, app-i hesht. Çdo vend ka një gjë të madhe; gjithë të tjerat janë rreshta të qetë.
- **Bota e vet.** Nata e logos (`nate` #10152b, `nateLart` për sipërfaqet), shkronja Literata për libra, fjali dhe tituj, shkronja e telefonit për komandat. Boja është ngjyra e vetme e gjallë: një pikë boje me emrin e vendit (Koka, Zemra, Barku, Duart). `krem` është faqja e librit: butoni i vetëm kryesor i një pamjeje. `horizont` vetëm për "sot" dhe ecurinë.
- **Rrëfimi.** Figura, pastaj vendi: libri në dorë te Biblioteka, ideja e ditës te Sot, fjalitë te Thesari si rreshta libri, gurët te Rruga, pastaj leximi, ku kontrollet i lënë vendin faqes.
- **Pamja e parë e çdo vendi.** Kreu me kthimin dhe emrin; menjëherë poshtë gjëja e parë: karta "në dorë" me shishen, ideja e ditës, fjalia e fundit, guri i fundit i hapur.
- **Forma.** Një komplet pjesësh (`src/kontrata/pamja/`): ekranet vendosin vetëm renditjen. Pa karta brenda kartave, pa vija anësore me ngjyrë, pa etiketa me shkronja të mëdha (vetëm mbi figurë), pa shenja teksti si ikona.

## Pjesët
| Pjesa | Kur |
|---|---|
| `Butoni` kryesor / dytesor / qete / rrezik | Një kryesor (krem) për pamje. `rrezik` vetëm për heqje, gjithmonë me konfirmim |
| `ButonIkone` | Kthimi, shto, tri pikat, mbyll. Gjithmonë me `etiketa` |
| `Cipa` | Zgjedhje mes pak gjërash; e zgjedhura me tonim dhe kufi, jo krem; `boja` për vendet |
| `Seksion`, `Grupi`, `Rresht` | Një pjesë me titull serif; rreshta me vijë të hollë mes tyre |
| `Fleta` | Çdo fletë nga poshtë; `tastiera` kur ka fushë teksti; `fundi` për atë që duhet të mbetet në pamje |
| `Pritja`, `Gabimi`, `Njoftimi`, `Bosh` | Hapja (blloqe të qeta, pa rrotë), gabimi me "Provo përsëri", lajmi i shkurtër, vendi bosh |
| `PikaEBojes` | Vendi i një ideje, gjithmonë me emrin pranë |
| `Shishja` (te `src/ekranet`) | Një libër: lartësia e bojës është leximi, ngjyra është vendi me më shumë ide prej tij, gri kur nuk ka ende (rregulli 116) |
| Shtyllat (Sot, Historia) | E njëjta rrumbullakosje dhe ngjyrë; `horizont` vetëm java ose dita e tanishme, dhe vetëm ajo ka numër. Muajt poshtë, një herë secili |
| Gurët e Rrugës | Tre forma guralecash, asnjë rreth; mbushen nga poshtë. Pa ar: ari do të thotë pauzë dhe kthim |
| `RreshtiILibrit` (te `src/ekranet`) | Një libër në listë me një veprim djathtas |

## Rregulla që dalin nga kjo punë
Janë te `docs/KONTRATA.md` (rregullat 59 e poshtë). Rrota (`ActivityIndicator`) mbetet vetëm për punë pa matje që nisi vetë përdoruesi (shkarkimi i një libri, shtimi i një skedari).
