# Dizajni i fazës 6: Plani i zhvillimit dhe historia

Burimi: përmbledhja e pronarit ("plan zhvillimi me lista librash sipas fushës, rekomandime, historinë e leximit dhe gjurmim") dhe skicat e Kodrës (D6 dhe "skicat e larmisë"): shtatë fusha, katër të hapura (Mendja, Produktiviteti, Trupi, Biznesi), tri në mjegull (Njerëzit, Paraja, Bota); tarraca = fushë, ishull myshku = nënndarje, vazo = libër; "Asnjë fushë nuk mbyllet: hapet kur mbjell librin e parë"; dreri: "Fushë ku nuk ke lexuar prej kohësh. Ftesë, jo qortim." Kjo fazë e ndërton planin si lista. Kodra 3D nuk lidhet me app-in pa vendimin e pronarit.

## Parimi
Plani i përgjigjet pyetjes "çfarë dua të rris dhe me cilët libra". Çdo libër zë një vend në një fushë. Historia tregon çfarë u bë, pa gara dhe pa faj.

## Hyrjet
- **Biblioteka**: rreshti i dytë nën "Libra falas": "Plani i zhvillimit · 7 fusha" → ekrani Plani.
- **Biblioteka**, fleta e veprimeve të një libri: "Vendose në një fushë" (ose "Fusha: Mendja · Qetësia" kur ka vend) → fleta e zgjedhjes së fushës.
- **Sot**: rreshti "Historia e leximit" poshtë qëllimit → ekrani Historia.

## Plani (ekrani)
- Koka "Plani i zhvillimit", mbrapa te Biblioteka.
- **Për ty** (deri në 3 karta, vetëm kur ka diçka të vërtetë për të thënë; çdo kartë thotë pse):
  1. Fusha me më shumë ide të kapura (ideja → libri → vazoja e tij): "Te Mendja ke 12 ide nga librat e tu." Pastaj: libri në lexim aty ("Vazhdo «X»"), ose libri i radhës ("Libri i radhës: «Y»"), ose një libër falas i rraftit të kuruar që i përket asaj fushe dhe s'është ende në plan ("Një libër falas për Mendjen: «Meditations»").
  2. Ftesa e drerit: një fushë me libra ku s'ke lexuar prej 21 ditësh: "Fusha Trupi të pret. Ke lexuar aty për herë të fundit më 3 nën." Pa fjalë faji.
  3. Një libër mbi 95%: "Je te fundi i «X»." me "E mbarova" (1.23.0).
  4. Kur plani është bosh: "Fillo me një fushë" dhe një libër falas për Mendjen.
- **Fushat**, një rresht për secilën, nga poshtë lart si te kodra: emri (serif), "3 libra · 1 në lexim · 2 të lexuar", një shirit i hollë me pjesën e lexuar. Fushat në mjegull janë të zbehta me "Në mjegull · kthjellohet me librin e parë"; mjegulla kthehet kur hiqet libri i fundit. Fusha hapet me prekje edhe në mjegull.

## Fusha (ekrani)
- Koka me emrin e fushës, mbrapa te Plani.
- Tri nënndarjet si seksione. Në secilën, vazot (më e vjetra lart): titulli, autori, gjendja ("Në radhë", "Në lexim · 38%", "E lexuar · 4 dhj"), dhe një prekje: **Lexo** (në raft), **Shkarko** (libër falas që s'është në raft), ose asgjë (titull për më vonë; merr librin e vet kur ai vendoset aty, ose me "Zgjidh librin nga rafti").
- Një libër mbi 95% që s'është shënuar: "E mbarova".
- "…" te çdo vazo: E mbarova / Nuk e kam mbaruar, Ndrysho titullin (për një titull pa libër), Zhvendose (fleta e fushës), Hiqe nga fusha (libri mbetet në raft; me konfirmim).
- "+ Shto" në çdo nënndarje → fleta me tri rrugë: **Nga rafti** (librat pa vend; bosh ka "Shto nga telefoni"), **Libër për më vonë** (titulli, autori opsional), **Libra falas për këtë fushë** (nga rafti i kuruar, kur ka).
- Nënndarje bosh: "Ende pa libra."

## Historia (ekrani)
- Koka "Historia e leximit", mbrapa te Sot.
- Lart, katër numra: "Këtë javë 2 orë 10 min", "Këtë muaj …", "Libra të lexuar 3", "Ide 41". Poshtë: "Veprime të bëra 6".
- **12 javët e fundit**: shtylla të thjeshta, një ngjyrë, java e sotme e theksuar; sipër secilës orët kur ka; një fjali për lexuesin e ekranit ("Më shumë: java e 25 nëntorit, 3 orë").
- **Sipas muajve** (më i riu lart): për çdo muaj, librat e lexuar me kohën ("Meditations · 2 orë 10 min · 5 ide") dhe librat e mbaruar atë muaj ("E mbarove më 4 dhj").
- Pa seanca: "Historia nis me seancën e parë të leximit."

## Fletët
Fletët me fushë teksti ndjekin mësimin 43 (KeyboardAvoidingView + ScrollView). Çdo rezultat që vjen vonë njoftohet edhe për VoiceOver (mësimi 45).

## Jashtë kësaj faze
Kodra 3D si pamje e planit (vendim i pronarit); ndryshimi i emrave të nënndarjeve; rekomandime nga katalogë të jashtëm.
