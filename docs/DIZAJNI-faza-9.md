# Dizajni i fazës 9: Lustrimi dhe ndjesia

Burimi: plani "Ngjyhja: plani deri te aplikacioni i përsosur" (faza 9: lëvizjet, shkronjat, ekranet bosh, aksesueshmëria), vendimi i pronarit më 6 dhj 2026 (shkronja Literata, karta e fazës 9) dhe pamjet e të gjitha ekraneve bosh në 412 dhe 320 pikë gjerësi (në skedarët e projektit, jo në depo: `/mnt/project-files/provat/web/faza-9/`). Asgjë e re nuk shtohet; çdo ekran që ekziston bëhet më i ngrohtë, më i qartë dhe më i sigurt.

## Parimi
Figura është qendra dhe vendet rrinë rreth saj. Kur hap një vend, ai vjen nga ana e vet; kur prek diçka, ajo përgjigjet nën gisht; kur një vend është bosh, figura të thotë çfarë vjen, pa faj. Teksti rritet bashkë me cilësimin e telefonit dhe asnjë rresht nuk pritet.

## Lëvizjet (rregulli 5: asgjë nuk lëviz me lëvizje të reduktuar)
| Çfarë | Si | Sa |
|---|---|---|
| Sot | vjen nga lart (përpara figurës) | 240 ms, 28 pikë + zbehje |
| Thesari | nga majtas | njësoj |
| Rruga | nga poshtë (pas figurës) | njësoj |
| Biblioteka | nga djathtas | njësoj |
| Një vend brenda një vendi (Libra falas, Plani, Fusha, Historia, Cilësimet) | nga djathtas; kur kthehesh te prindi, prindi vjen nga majtas | njësoj |
| Libri | ngjitet nga poshtë | njësoj |
| Kthimi te figura | figura shfaqet butë (zbehje) | 240 ms |
| Fletët (veprimet, fusha, qëllimi, kopja, "Aa") | ngjiten nga poshtë | 240 ms |
| Çdo buton | zbehet pak nën gisht (`SHTYPUR`, 0,72) | sa mban gishti |

Asgjë nuk lëviz brenda skenës 3D; kalimet janë vetëm të ekraneve rreth saj.

## Shkronjat
- **Literata** (licenca SIL OFL 1.1, skedari `OFL.txt` pranë shkronjave), e zgjedhur nga pronari mes Literata, Source Serif 4 dhe Lora.
- `SHKRONJA.serif` (400) për tekstin serif dhe leximin; `SHKRONJA.serifTitull` (600) për titujt e ekraneve dhe emrat (madhësia xl e lart, ose çdo serif që ishte i trashë); `SHKRONJA.serifPjerret` për serif në kursiv. Mbi këto familje nuk vihet `fontWeight` ose `fontStyle` (Android nuk i zbaton te shkronjat e shtuara).
- Etiketat e vogla, butonat dhe numrat mbeten me shkronjën e telefonit (lexohen më mirë në madhësi të vogla).
- Faqet EPUB lexohen me Literata, e futur brenda faqes së lexuesit (4 skedarë woff2, vetëm shkronjat latine, rreth 100 KB gjithsej; pa internet). PDF-të mbeten si janë.

## Ekranet bosh
Një komponent i vetëm, `Bosh`: figura e logos (vija të lehta, pa sfond, 120 pikë, dekorative për lexuesin e ekranit), një titull serif, një rresht i butë dhe të shumtën një rrugë përpara.

| Vendi | Titulli | Rreshti | Rruga përpara |
|---|---|---|---|
| Thesari pa asnjë ide | Thesari pret fjalinë e parë | Kur lexon, mbaj shtypur një fjalë, prek «Gjithë fjalinë» dhe zgjidh ku jeton: Koka, Zemra, Barku ose Duart. | Vazhdo «X» me libër në dorë, përndryshe Hap Bibliotekën (1.23.0) |
| Rruga pa asnjë veprim | Rruga nis me një veprim | Te Thesari, zgjidh një fjali dhe «Ktheje në veprim». Çdo veprim i kryer shton bojë te Duart. | Hap Thesarin |
| Rruga pa asnjë fjali (1.23.0) | Rruga nis me një veprim | Kap një fjali gjatë leximit dhe ktheje në veprim. Çdo veprim i kryer shton bojë te Duart. | Vazhdo «X» ose Hap Bibliotekën |
| Historia pa asnjë seancë | Historia nis me leximin e parë | Çdo seancë leximi dhe çdo libër i mbaruar mblidhen këtu, javë pas jave. | (asnjë) |

Filtrat pa rezultat, nënndarjet e fushave ("Ende pa libra.") dhe kërkimi pa rezultat mbeten rreshta të shkurtër: aty bosh do të thotë "jo këtu", jo "ende asgjë".

## Shkronjat e mëdha
- Teksti ndjek cilësimin e telefonit pa kufi, përveç hapësirave të fiksuara mbi figurë (katër butonat, karta, data, rreshti i arit) dhe çipave në një rresht, ku kufiri është `SHKALLA_MAKS` = 1,3.
- Asnjë lartësi e fiksuar për rreshta me tekst: `minHeight`. Rreshtat me buton pranë fushës (kërkimi te Libra falas) kalojnë në dy rreshta kur s'ka vend.
- Provohet në ueb me tekst 1,3 dhe 2 herë më të madh, në 412 dhe 320 pikë.

## Aksesueshmëria
- Çdo `Pressable` ka rol dhe etiketë shqip; çdo titull seksioni ka rolin `header`; çelësat kanë etiketë dhe gjendje; figurat dekorative fshihen nga lexuesi i ekranit.
- Asnjë tekst që lexohet dy herë (shpjegimi i dukshëm nuk përsëritet si `accessibilityHint`).

## Jashtë kësaj faze
Rrotullimi i figurës si navigim (vendim i pronarit), çdo ndryshim në skenë, ngjyra të reja, dhe ekrane të reja.
