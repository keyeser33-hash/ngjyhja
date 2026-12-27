# Dizajni i fazës 1: figura në qendër dhe leximi

Burimi: kanavaca "Lexuesi · Tri versionet (skica)", bordet "E · Rrotullo dhe afro · navigimi" (ekranet 1–6) dhe "E · regjistrimi, librat, leximi, kapja" (ekranet 10–11), dhe logoja përfundimtare (`assets/logo/`). Skicat janë me besnikëri të ulët: merren rrjedhat dhe përmbajtja, jo pikselat. Ngjyrat dhe hapësirat janë te `src/kontrata/tema.ts`.

## Parimi
Figura është qendra. Aplikacioni hapet te figura, në ekran të plotë, pa shirit skedash. Katër anët rreth saj janë vendet: përpara Sot, majtas Thesari, pas Rruga, djathtas Biblioteka. Çdo vend hapet edhe me një buton të dukshëm.

## Bota (faqja hyrëse)
- Skena në ekran të plotë, nata e logos pas saj.
- Lart: etiketë e vogël me shkronja të mëdha, "SOT · e diel" (dita e vërtetë, shqip).
- Katër butona rreth figurës, secili në anën e vet: lart "Sot", majtas "Thesari", poshtë "Rruga", djathtas "Biblioteka". Të lehtë, si xham mbi skenë, 48 px të paktën; nuk e mbulojnë figurën.
- Poshtë, kur ka një libër të nisur: karta "Vazhdo" me titullin dhe përqindjen ("Meditime · 38%"). Prekja hap librin te faqja e fundit. Kur nuk ka libër: "Shto librin e parë", që çon te Biblioteka.
- Rreshti i diagnostikës nuk duket; hapet nga një buton i vogël "Diagnostika" dhe mbyllet po aty.
- Asnjë buton prove.

## Biblioteka
- Librat si shishe boje mbi gur (formë e thjeshtë, e vizatuar me pamje të rregullta, pa imazhe). Shishja e mbushur deri te përqindja e leximit; titulli poshtë saj, përqindja pranë.
- Një shishe e zbrazët me vija: "Shto një libër". Hap zgjedhësin e skedarëve: "PDF ose EPUB, një ose disa; mbeten në telefon" (që nga 1.23.0 zgjidhen edhe disa njëherësh).
- Prekja e një shisheje hap librin. Mbajtja shtypur (dhe një buton i dukshëm "…") hap veprimet: "Hiqe nga rafti", me konfirmim që thotë se skedari origjinal nuk preket.
- Gjendjet: bosh ("Rafti është bosh. Shto librin e parë."), ngarkim, gabim me "Provo përsëri".
- Rafti falas, kërkimi i burimeve dhe propozimi për radhën nuk janë në këtë fazë.

## Sot, Thesari, Rruga
Hapen, por janë bosh me ndershmëri: një fjali se çfarë do të jetojë aty dhe se vjen më vonë. Sot tregon edhe kartën "Vazhdo".

## Leximi
- Ekran i plotë dhe i qetë. Lart: titulli i librit dhe vendi ("42 / 110" për PDF, "38%" për EPUB), dhe butoni "Mbaro" që kthen te vendi nga erdhe.
- Faqja kthehet me prekje në skaj të majtë ose të djathtë, me rrëshqitje, dhe me dy butona të dukshëm.
- Poshtë: "Aa" (madhësia e shkronjave për EPUB; për PDF afrimi) dhe tema e faqes: krem, e errët, sepia.
- Libri hapet aty ku u la. Vendi ruhet sa herë ndryshon dhe kur del.
- "Përkthe", "Faqet" dhe "12 ide" nuk janë në këtë fazë (kapja vjen në fazën 2).

## Jashtë kësaj faze
Regjistrimi, hapat e parë, mësimi i lëvizjeve, kapja e ideve, mbyllja e seancës, rrotullimi i kamerës si navigim (shih gjetjen e agjentit `ekranet` për çfarë lejon skena nga jashtë).
