# Dizajni i fazës 8: Figura e gjallë

Burimi: përmbledhja e pronarit ("Uji është materiali bazë i figurës, me gjendjet akull, avull; gurët e çmuar janë shpërblim"), plani "Ngjyhja: plani deri te aplikacioni i përsosur" (faza 8) dhe vendimi i pronarit më 6 dhj ("vazhdojme": nis fazën 8 pa prekur skenën). Skena (versioni 9) i ka të gjitha brenda: pesë gjendjet (`MOODS`), ujin që ngrin dhe avullon (`WSTATE`), katër damarët e arit (`ngjyhja3d.seams`), gurin që rritet nga baza dhe tingujt. App-i vendos vetëm KUR, nga leximi.

## Parimi
Figura tregon pa fjalë si po shkon leximi: e qetë kur lexon, e ngrirë kur ke munguar, e ngritur në avull kur kap një ide, me unazë drite kur mbaron një libër. Asnjë gjendje nuk qorton: akulli thotë "Boja nuk humbet, vetëm pret." dhe kthimi lë ar, jo plagë.

## Gjendjet

*Që nga 1.7.0 qëndrimi i trupit, Përqendrimi, Kremtimi pa avull dhe unazat e arit janë te `docs/DIZAJNI-figura.md`.*

| Kur | Gjendja e skenës | Si duket | Sa zgjat |
|---|---|---|---|
| Ke lexuar ose kapur një ide në 3 ditët e fundit, ose s'ke lexuar kurrë | Qetësi (`today`) | ujë i lëngët, dritë e butë | gjendje e qëndrueshme |
| 3 ditë ose më shumë pa asnjë seancë dhe asnjë ide | Pritje (`away`) | akull, mjegull mbi gur, dritë e ftohtë | derisa të lexosh |
| Kthehesh te figura me ide të reja | Frymëzim (`idea`) | avull, figura ngrihet, shkëndija | rreth 10 s |
| Kthehesh te figura pasi shënove një libër "të lexuar" | Kremtim (`done`) | unazë drite ngjitet nëpër trup, katër vendet tingëllojnë | rreth 9 s |
| Kthimi pas 3+ ditësh, me një ide të kapur atë ditë | damar ari (deri në 4) | një vijë ari mbetet në trup | përgjithmonë |

- Ditët janë ditët vendore të telefonit (rregulli 24). Damarët numërohen nga historia e ruajtur, ndaj mbijetojnë edhe një kopje rezervë.
- Kremtimi fiton mbi Frymëzimin kur ndodhin bashkë. Një çast luhet vetëm një herë dhe vetëm kur figura duket; çfarë ka parë figura ruhet te preferencat, që të mos luhet sërish pas rihapjes.
- Herën e parë pas përditësimit asgjë nuk luhet: e tashmja merret si e parë.

## Mbi figurë
- **Pritje**: karta poshtë mban mbititullin "Boja nuk humbet, vetëm pret." (në vend të "Vazhdo aty ku e le"), me të njëjtin libër për të vazhduar.
- **Damar i ri**: një rresht i shkurtër mbi kartë, rreth 5 s: "U ktheve. Pauza mbeti te ti si damar ari." (lexohet edhe nga lexuesi i ekranit).
- **Kremtim**: dridhje e lehtë "sukses" (kur dridhjet janë të ndezura) dhe karta bëhet: mbititulli "E mbarove «X»", titulli "Libri i radhës: «Y»" (prek → hap librin). Libri i radhës: vazoja tjetër e së njëjtës fushë në plan (më e vjetra), ose libri i lexuar së fundmi që s'është mbaruar; gjithmonë një libër në raft, me skedar, i palexuar. Pa të: "Zgjidh librin e radhës" → Biblioteka. Karta kthehet si më parë sapo hap një vend.
- **Frymëzim**: vetëm skena (avulli); pa tekst.

## Te Sot
Rreshti "Guri yt": emri dhe pse, me fjalët e vetë skenës ("Ujë dhe safir. Sepse Koka kryeson…"). Shfaqet kur skena e ka treguar të paktën një herë.

## Cilësimet → "Figura"
- **Tingulli i figurës**: i fikur derisa ta ndezësh. Kur ndizet, figura tingëllon lehtë kur hapet (butoni i skenës lëshon një tingull kur ndizet) dhe te kremtimi; avulli i Frymëzimit është pa zë në skenë. Në telefon mund të duhet një prekje mbi figurë që zëri të nisë.
- **Dridhjet e lehta**: të ndezura. Një prekje e lehtë kur kap një fjali; një "sukses" kur figura kremton.

## Si lidhet (pa prekur skenën)
- Gjendja e qëndrueshme: ura vendos `#mood` dhe ngjarjen `change` të skenës, dhe e mban te çelësi i vet `ngjyhja.ura.baza`, që skena ta nisë drejt në akull pas një rinisjeje. Deri te 1.5.0 përdorte çelësin e skenës `ngjyhja.bota.mood`, dhe peizazhi mbetej i ngrirë pas kthimit (rregulli 94, mësimi 116).
- Damarët: çelësi i skenës `ngjyhja3d.seams`; skena e lexon vetëm kur niset, ndaj ura kërkon një rinisje kur numri ndryshon (bashkë me bojën, një rinisje e vetme).
- Çastet: `#mood` = `idea` ose `done`, pastaj ura e kthen gjendjen e qëndrueshme pas 10 s. Nëse skena po riniset, çasti pret nisjen e re.
- Tingulli: butoni i skenës `#sound` (`aria-pressed`). WebView-i lejon zërin pa prekje (`mediaPlaybackRequiresUserAction={false}`).
- Guri: ura lexon pllakën e skenës `#p-gem`/`#p-gemd` dhe ia dërgon app-it si tekst.

## Jashtë kësaj faze
Përqendrimi (`reading`): figura nuk duket gjatë leximit, ndaj s'ka ku të tregohet. Rrotullimi i figurës si navigim dhe çdo ndryshim në skenë (vendime të pronarit). Lënda e zgjedhur me dorë (skena e ka; app-i e lë "sipas leximit"). Që nga 1.11.0 zgjidhet: [DIZAJNI-pamja.md](DIZAJNI-pamja.md).
