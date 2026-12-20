# Dizajni: kapja e idesë me një prekje (koncepti 6)

Burimi: zgjedhja e pronarit më 20 dhj 2026 (koncepti 6 "Ngjyhja jote, e përmirësuar"), artboard-i "6 · Ngjyhja jote · kapja e një ideje" te kanavaca "Ngjyhja · pesë konceptet". Shembuj nga Mobbin: Fable (rrathët e ngjyrave mbi fjalinë), ElevenReader dhe Blinkist (njoftimi i errët poshtë me një veprim).

## Si punon
- Mbaj shtypur dhe zgjidh një fjali. Pranë saj del **pilula** e errët: Koka, Zemra, Barku, Duart (rrathë me ngjyrën e vendit) dhe "Mbyll". Një prekje te ngjyra e kap (si te faza 2, rregulli 20).
- Pilula rri **poshtë** fjalisë, 28 pikë larg, që të mos mbulojë dorezat e zgjedhjes; sipër rri zakonisht menyja e telefonit (Kopjo…). Kur poshtë s'ka vend, del sipër. Shigjeta tregon fjalinë. Kur vendi i fjalisë s'dihet (faqja s'e mati, faqja u kthye, fjalia doli nga ekrani ose është shumë e gjatë), pilula pret në fund të faqes, pa shigjetë. Llogaria është te `vendiIPilules` (`src/lexuesi/logjika.ts`), me teste.
- Pas kapjes pilula mbetet aty për 5 s: vendi i zgjedhur shënohet me unazë, butoni i pestë bëhet "Shënim". Prekja e një vendi tjetër e **kalon** idenë atje (ideja është vetëm disa sekonda e vjetër, pa rikujtim e pa veprim: kapet sërish te vendi i ri, e para hiqet, shënimi vjen me të; nëse heqja dështon, kopja e re hiqet, që ideja të mos dalë dy herë).
- Poshtë del **njoftimi**: figura e vogël me pikën e bojës te vendi (Koka koka, Zemra gjoksi, Barku barku, Duart të dyja duart), "U kap te Zemra", "Bukuria mori një pikë bojë" dhe "Zhbëj". Te EPUB-i fjalia merr ngjyrën e vendit menjëherë.
- Pilula dhe njoftimi janë me ngjyrat e natës në çdo temë leximi; te tema e errët një shkallë më të çelura (`nateLart`).
- Pilula pas kapjes ikën kur kthehet faqja, kur rrotullohet një faqe PDF, kur zgjidhet fjali e re, me "mbrapa" të Android-it ose kur hapet "Aa". Njoftimi mbetet.

## Ura faqe ↔ lexues (rregulli 23)
- `zgjedhja` merr `kuti` opsionale: kutia e fjalisë në pikselat e faqes (= pikat e zonës së leximit). Te EPUB-i i shtohet vendi i kornizës së librit. Kontrollohet në hyrje (`kutiaNga`); një kuti e keqe hidhet, fjalia jo.
- Kur një faqe PDF rrotullohet me fjali të zgjedhur, faqja dërgon sërish `zgjedhja` me kutinë e re (më shumë një herë në 120 ms); pa fjali, dërgon një herë `rrotulloi`.

## Jashtë kësaj pune
Nënvizimi në PDF, menyja e telefonit brenda pilulës (`menuItems` i WebView), ndryshimi i vendit më vonë nga Thesari.
