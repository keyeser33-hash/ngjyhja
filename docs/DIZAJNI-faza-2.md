# Dizajni i fazës 2: kapja e fjalive

Burimi: përmbledhja e pronarit ("Çfarë është aplikacioni": kap fjali dhe ide; çdo ide lëshon bojë aty ku jeton: Koka qetësia, Zemra bukuria, Barku disiplina, Duart zbatimi), `docs/DIZAJNI-faza-1.md` ("12 ide" te leximi u la për fazën 2), dhe teksti i Thesarit në fazën 1 ("Këtu do të mblidhen fjalitë që kap gjatë leximit, secila me ngjyrën e vendit të vet"). Ngjyrat janë te `src/kontrata/tema.ts` (`koka`, `zemra`, `barku`, `duart`).

## Parimi
Kapja duhet të jetë më e lehtë se mos-kapja: një prekje e gjatë dhe një prekje. Shënimi është opsional dhe vjen pas, kurrë si pengesë. Kthimi te figura tregon bojën e re: kjo është shpërblimi.

## Versionet që u peshuan
- **A, shiriti i kapjes (zgjedhur).** Pasi zgjedh një fjali, poshtë faqes del një shirit me fjalinë dhe katër butona boje. Një prekje e kap. Pastaj për 5 sekonda: "U kap te Zemra · Shënim · Zhbëj".
- **B, fleta e plotë.** Zgjedhja hap një fletë me fjalinë, katër vendet dhe fushën e shënimit, pastaj "Ruaj". Më e plotë, por dy-tre prekje më shumë për çdo kapje.
- **C, kap tani, vendos më vonë.** Fjalia shkon te Thesari pa vend, dhe vendin e zgjedh kur e rishikon. Më e shpejta, por boja nuk lëshohet në çast dhe figura nuk ndryshon.
A mban një prekje dhe e lë bojën të ndodhë menjëherë; B dhe C mbeten të mundshme nëse A nuk të pëlqen në telefon.

## Leximi
- Mbaj shtypur dhe zgjidh një fjali (zgjedhja e zakonshme e telefonit). Poshtë del **shiriti i kapjes**: fjalia në dy rreshta, në thonjëza «», dhe katër butona të rrumbullakët me ngjyrën e vendit: **Koka · Zemra · Barku · Duart**, secili me cilësinë poshtë (qetësia, bukuria, disiplina, zbatimi). Një "×" e mbyll pa kapur.
- Prekja e një vendi e kap. Shiriti bëhet njoftim për 5 s: "U kap te Zemra", me "Shënim" (hap një fletë të vogël me fushë teksti dhe "Ruaj") dhe "Zhbëj" (e heq menjëherë, pa pyetje).
- Fjalitë e kapura në EPUB nënvizohen në tekst me ngjyrën e vendit, të lehtë. Që nga 1.23.0 edhe te PDF-ja.
- Lart, pranë "Mbaro": **"N ide"** (numri i ideve të këtij libri; fshihet kur është 0, por vendi i tij mbetet). Hap fletën "Idetë e këtij libri": lista, më e reja lart; prekja e një ideje të çon te vendi i saj në libër. Çdo rresht ka ⋯: vend tjetër, shënimi, "Hiqe" (1.23.0).
- Butoni "mbrapa" i telefonit mbyll shiritin, fletën e shënimit ose listën, një nga një (rregulli 15).

## Thesari
- Koka me "‹" si vendet e tjera, titulli "Thesari" dhe numri gjithsej.
- Filtra si çipa: **Të gjitha · Koka · Zemra · Barku · Duart**, secili me numrin e vet.
- Çdo ide është një kartë: buzë e majtë me ngjyrën e vendit, fjalia me shkronja serif, poshtë: titulli i librit · "f. 42" për PDF · data ("5 dhj"). Shënimi, kur ka, në rresht më vete, i pjerrët.
- Një prekje mbi fjalinë, butoni "…" ose mbajtja shtypur hap veprimet: **Hap te libri**, **Shënim** (shto ose ndrysho), **Hiqe** (me konfirmim: "Ta heq këtë fjali? Nuk kthehet më.", ose "Ta heq këtë fjali bashkë me shënimin tënd? Nuk kthehen më.").
- Një libër i hequr nga rafti: "Libër i hequr nga rafti" në vend të titullit, pa "Hap te libri".
- Gjendjet: bosh ("Thesari është bosh. Kur lexon, mbaj shtypur një fjalë, prek «Gjithë fjalinë» dhe zgjidh ku jeton…", me "Vazhdo «X»" ose "Hap Bibliotekën"), ngarkim, gabim me "Provo përsëri". Një filtër bosh: "Ende asnjë fjali te Zemra."

## Figura
- Boja e çdo vendi vjen nga numri i ideve aty (`bojaNgaIdete`): rritet shpejt në fillim dhe ngadalë më pas, që figura të ndryshojë për muaj. Ideja e parë duket gjithmonë. Skena nuk ndryshohet: boja dërgohet me mesazhin `boja` që ekziston që nga faza 0. (Që nga 1.6.0 një ide është një pikë: `pikatESkenes`, `docs/DIZAJNI-figura.md`.)

## Biblioteka
- Konfirmimi i heqjes shton: "Fjalitë që ke kapur nga ky libër mbeten në Thesar."

## Jashtë kësaj faze
Rikujtimi (1, 7, 30, 90 ditë), Sot me idenë e vjetër, planet te Rruga, zgjerimi automatik i zgjedhjes në fjali të plotë, përkthimi. (Nënvizimi në PDF erdhi te 1.23.0.)
