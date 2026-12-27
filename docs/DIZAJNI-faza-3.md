# Dizajni i fazës 3: Sot

Burimi: përmbledhja e pronarit (app-i ekziston që "të më motivojë të lexoj"; "historia e leximit dhe gjurmim"), modeli `Rikujtim` me `HAPAT_E_RIKUJTIMIT = [1, 7, 30, 90]` (i shkruar që në fazën 0), teksti i Sot në fazën 1 ("Këtu do të të presë çdo ditë një ide e vjetër dhe leximi i ditës"), dhe "mbyllja e seancës" e lënë jashtë fazës 1.

## Parimi
Sot i jep një arsye të vogël çdo dite për t'u kthyer: një fjali e vetes që kthehet, dhe sa ke lexuar sot kundrejt qëllimit. Asnjë faj, asnjë numër i kuq: një ditë e humbur thjesht nis numërimin nga e para.

## Sot (ekrani)
Lart poshtë:
1. **Leximi i sotëm**: një unazë e hollë (ose shirit) me minutat e sotme kundrejt qëllimit ("12 nga 20 min"; nga qëllimi e lart "35 min · qëllimi u arrit"), dhe "3 ditë rresht" kur ka. Prekja e qëllimit e ndryshon: 10, 15, 20, 30, 45, 60 min.
2. **Vazhdo**: karta e fazës 1.
3. **Ideja e ditës**: një kartë me buzën në ngjyrën e vendit, fjalia me serif, libri. Dy butona: **"E mbaj mend"** (ideja kthehet më vonë: pas 1, 7, 30, 90 ditësh, pastaj quhet e mësuar) dhe **"Përsërite"** (kthehet nesër). Nën ta shënimi i lexuesit, kur ka. Një lidhje "Hap te libri". Kur ka disa për sot: "1 nga 3". Kur s'ka asnjë: "Asnjë ide për sot. E radhës vjen më 12 dhj." Kur s'ka fare ide: "Kap fjalinë e parë gjatë leximit dhe ajo do të të presë këtu."
4. Javën: shtatë shtylla të vogla me minutat e çdo dite (e hëna deri e diela), dita e sotme e theksuar.

## Figura
Butoni "Sot" merr një pikë të vogël me ngjyrë kur ka ide për sot (`sotPret > 0`), me etiketë të aksesueshme "Sot, 2 ide të presin".

## Leximi: seanca
- Seanca nis kur libri hapet dhe numëron vetëm kohën aktive: ndalet kur app-i del në sfond dhe pas 5 minutash pa asnjë lëvizje faqeje ose kapje.
- "Mbaro" pas një seance prej të paktën 1 minute tregon **mbylljen e seancës**: "18 min · 34% → 41% · 2 ide", me "Kthehu" (vetëm një prekje). Seanca ruhet edhe kur dilet ndryshe (butoni "mbrapa", app-i mbyllet), pa kartën.
- Seancat nën 20 sekonda nuk ruhen.

## Jashtë kësaj faze
Kujtesa ditore me njoftim (faza 7), statistikat e gjata (faza 6).
