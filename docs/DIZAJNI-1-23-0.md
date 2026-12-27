# Dizajni i versionit 1.23.0: kontrolli i plotë jashtë skenës

Burimi: porosia e Andit më 27 dhjetor 2026 (gjithçka në detaje) dhe një kontroll i çdo ekrani jashtë skenës 3D: 237 gjetje, 224 të vërtetuara me provë. Ato që nuk duan vendim të tij u ndoqën këtu, në njëmbëdhjetë pjesë me pronarë të ndarë; secila u lexua nga një kontrollues i dytë. Rregullat e reja janë te `docs/KONTRATA.md`, 200 deri 211; mësimet te `docs/MESIMET.md`, nga 250. Baza e të dhënave mbetet te versioni 6; asnjë leje e re, asnjë shërbim i ri. Një kod si `idete-3` është numri i gjetjes.

## Katër vendime të përbashkëta
- **Askush nuk e humb vendin.** Kush hap një libër nga Thesari, Rruga ose Libra falas kthehet te i njëjti rresht (rregulli 205); një shkarkim vazhdon kur largohesh (204); një libër pa skedar të çon te fleta e tij (206).
- **Një e vërtetë, e thënë një herë.** I njëjti numër kudo (200), e njëjta ditë kudo (202, 203), i njëjti libër një herë në raft (207, 208), dhe çdo gabim thotë çfarë mund të bësh.
- **Prekja e dytë nuk bën asgjë.** Çdo gjë që ndryshon nën gisht pret 350 ms (99); butonat e kuq gjithashtu.
- **Butoni shihet.** "Anulo", "Ruaj" dhe gabimi rrinë te fundi i fletës; një fletë që nuk nxihet e hap vendin e plotë (209).

## Jashtë: vendimet e Andit
Kërkimi te Gutenberg me shërbimin e vet në vend të Gutendex (do një adresë kontakti dhe një ndryshim të politikës); radha dhe kërkimi te një raft i gjatë; "Hiq anët e bardha" i ndezur që në fillim; "Para" që rrëshqet më parë një faqe më të lartë se ekrani; një rresht te Sot për veprimet e sotme; një fjalë e vetme, "fjali" ose "ide", kudo; "Ruaje në telefon" për kopjen te Android. Ato që duan numra nga telefoni (shpejtesia-4 deri 7 dhe 10) presin provën.

## Lexuesi: librat EPUB

- lexuesi-epub-1: e njëjta fjali e kapur dy herë është një shenjë e vetme, me ngjyrën e fundit; "Zhbëj" lë vetëm shenjën e parë dhe asgjë nuk errësohet.
- lexuesi-epub-2: te librat e Project Gutenberg libri mbaron te faqja e fundit e autorit: aty shkruan 100%, dhe kërcimi te 100% të çon aty, jo te licenca. Te çdo libër 100% shihet vetëm te faqja e fundit; faqja para saj thotë 99%.
- lexuesi-epub-3: një kapitull me një gabim të vogël në skedar lexohet i tërë, jo vetëm deri te gabimi dhe pa kutinë e kuqe në anglisht.
- lexuesi-epub-4: një tabelë më e gjerë se faqja ngushtohet aq sa duhet: shkronja pak më të vogla, pastaj fjalë të ndara. Numrat e shkurtër nuk ndahen. Faqja tjetër nuk mbulohet më nga fundi i tabelës. Tabelat që zinin vend si më parë nuk preken. Kur një kapitull i tërë është shkruar brenda një tabele, ngushtohet vetëm tabela e gjerë brenda tij; teksti mban madhësinë që zgjodhi lexuesi.
- lexuesi-epub-6: numri i faqes te një tabelë përmbajtjeje të çon te kapitulli; nuk quhet më shënim.
- lexuesi-epub-8: një libër i kyçur nga shitësi nuk hapet me faqe të bardha ose shenja pa kuptim; faqja e di dhe e thotë.
- lexuesi-epub-9: në natë, vizatimet e zeza pa sfond (PNG, SVG) shihen, edhe formulat që marrin ngjyrën e tekstit; fotografitë dhe kopertinat, çdo lloj skedari, mbeten pa shirita të çelët anash.
- lexuesi-epub-11: përqindja në minutën e parë mat gjatësinë e kapitujve, jo numrin e tyre; nuk kërcen më me 10 a 12 pikë.
- lexuesi-epub-12: një vend që nuk është në këtë skedar nuk hesht më: faqja mbetet ku ishte dhe e njofton lexuesin.
- lexuesi-epub-14: kur fjalia vazhdon te faqja tjetër, shiriti e thotë: "Vazhdon te faqja tjetër, merret e tëra."
- lexuesi-epub-15: një adresë interneti te teksti nuk duket më si lidhje që nuk hapet; është tekst.
- lexuesi-epub-16: një kapitull që mungon në skedar thotë "Kjo pjesë mungon në skedar." dhe libri vazhdon te tjetri.
- lexuesi-epub-17: në shfletues punojnë edhe shënimet që janë brenda të njëjtit kapitull.
- lexuesi-epub-19: librat japonezë dhe kinezë të shkruar nga lart poshtë faqosen nga e majta në të djathtë, siç lexohen rreshtat këtu; arabishtja mbetet nga e djathta.
- shpejtesia-2: përqindja e saktë e një libri të gjatë del brenda disa sekondash, jo pas gjysmë minute.
- (nga rishikimi) kthimi i faqes sapo hapet libri nuk lë më faqe bosh ose fjalën "undefined" me 100%. Te një kapitull i tërë në tabelë përqindja ecën faqe pas faqeje.
- shpejtesia-3: një faqe leximi vetëm për EPUB, 549 KB në vend të 2,4 MB: libri hapet më shpejt.

## Lexuesi: PDF-ja

- lexuesi-pdf-1: librat e skanuar me JBIG2, CCITT ose JPEG 2000 hapen; më parë faqet dilnin bosh.
- lexuesi-pdf-2: një zmadhim i ri, "Hiq anët e bardha", kthimi i telefonit ose një faqe më e ulët i mban në ekran rreshtat që po lexoheshin. Kush rri te fillimi i rreshtave mbetet te fillimi.
- lexuesi-pdf-3: një gisht që kalon pak fundin e rreshtit nuk merr më rreshta të tjerë; zgjedhja ndalet aty. Edhe kur fjalia mbaron me numrin e një shënimi: zgjedhja merr fjalinë, jo gjithë faqen.
- lexuesi-pdf-4: një fjalë e ndarë në fund të rreshtit ruhet e plotë ("njerëzit"), dhe "Tiranë-Prishtinë" mbetet siç shkruhet.
- lexuesi-pdf-5: fjalitë e kapura te një PDF kanë ngjyrën e vendit te faqja, dhe kthimi te një fjali e sjell atë në ekran. Kur dy fjali rrinë në një faqe, hapet ajo që u prek, edhe nga Thesari, Sot dhe Rruga.
- lexuesi-pdf-6: te një libër i skanuar thuhet "Ky libër është i skanuar. Faqet janë fotografi, ndaj fjalitë nuk zgjidhen dot këtu." në vend të gjestit; gjesti mësohet te libri tjetër.
- lexuesi-pdf-7: lidhjet e vetë librit punojnë: përmbajtja e shtypur të çon te kapitulli, numri i shënimit te shënimi, dhe "Kthehu" të kthen te i njëjti rresht. Adresat e internetit mbeten pa veprim. Një numër i vogël gjendet edhe kur gishti bie pak anash, dhe fjalët pranë tij zgjidhen si gjithë të tjerat.
- lexuesi-pdf-8: një PDF i kyçur kërkon fjalëkalimin dhe hapet. Një fjalëkalim i gabuar thuhet. Nuk ruhet askund. Ndërsa pritet fjalëkalimi, as ekrani as zëri nuk thonë "Po hapet libri".
- lexuesi-pdf-9: kur shkronjat e një PDF-je nuk lexohen dot, shiriti e thotë dhe asnjë varg shenjash nuk ruhet si fjali.
- lexuesi-pdf-11: dy gishta e zmadhojnë faqen, me hapat e "Aa"; pika mes gishtave mbetet nën gishta dhe asnjë faqe nuk kthehet. Zmadhimi mbetet për faqen dhe librin tjetër.
- lexuesi-pdf-12: një PDF me një faqe të gjatë hapet ku mbeti leximi dhe nuk është 100% që në fillim. Kush prek aty një ide ose një shënim e ka vendin e vet të ruajtur, dhe "Kthehu ku ishe" e kthen te i njëjti rresht.
- lexuesi-pdf-14: një faqe e kthyer ndërsa vizatohej diçka tjetër numërohet dhe ruhet gjithmonë.
- lexuesi-pdf-18: "Hiq anët e bardha" heq edhe të bardhën mbi rreshtin e parë të çdo faqeje.
- lexuesi-pdf-19: numrat e shtypur te libri shihen: "3 (7 / 12)" te koka, te lista e kapitujve, te "Kthehu te faqja…" dhe te karta e mbylljes; fusha i gjen, edhe "iv".
- lexuesi-pdf-20: në natë fotografitë mbeten me ngjyrat e veta; skanimet dhe vizatimet mbi letër të bardhë errësohen me faqen.
- lexuesi-pdf-22: një kapitull që nis në mes të faqes hapet te titulli i tij, dhe lista shënon kapitullin që u zgjodh.
- shpejtesia-3 (PDF): `ngarkoFaqen('epub')` merr faqen pa pdf.js.

## Lexuesi: ekrani rreth faqes

- hapat-1, biblioteka-1 (pjesa e lexuesit): te fundi i librit dhe te karta e mbylljes, nga 95%, del "E mbarova". Te fundi i librit butoni rri në mes, nën fjalinë, larg skajeve ku kthehet faqja: një prekje e dytë te skaji nuk e shënon librin. Pas prekjes: "«X» u shënua si i lexuar." Nuk del pas një kërcimi që nuk është bërë lexim, as për një libër tashmë të lexuar. Kthehet mbrapsht te Biblioteka.
- hapat-4, lexuesi-epub-10, lexuesi-pdf-16: "Je te fundi i librit." dhe "Je te fillimi i librit." shihen poshtë faqes për 4 sekonda (me "E mbarova" 10), nuk dëgjohen vetëm. Butoni pa faqe nga ajo anë zbehet, por përgjigjet; te PDF-ja zbehet sapo hapet faqja e parë ose e fundit.
- hapat-8: te "Idetë e këtij libri" çdo fjali ka ⋯: vend tjetër, "Shto shënim" ose "Ndrysho shënimin", "Hiqe" me pyetje. Fjalët e saj ndryshohen te Thesari.
- hapat-19: e njëjta fjali e zgjedhur përsëri nuk dyfishohet. Te i njëjti vend: "Është tashmë te Zemra". Te një vend tjetër: "Kaloi te Koka", dhe "Zhbëj" e kthen ku ishte. Data, shënimi, rikujtimi dhe veprimet mbeten. Nuk numërohet te karta e mbylljes.
- hapat-15, lexuesi-pdf-17: paneli Aa mbyllet me një prekje mbi faqe (faqja nuk kthehet) dhe me "Para" ose "Mbrapa".
- hapat-16: karta e mbylljes ka "Vazhdo leximin". Libri hapet te faqja që ishte në ekran, me një lexim të ri; koha nuk numërohet dy herë. Pas një kërcimi (kapitull, përqindje, ide) kthehet po ajo faqe, me "Kthehu te 16%" poshtë. Karta e fjalisë së parë fare del vetëm një herë, dhe rripi bosh i këshillës ikën. Kur leximi nuk u ruajt, karta mbetet dhe e thotë.
- tekstet-4, lexuesi-pdf-13: një skedar i dëmtuar, i kyçur ose që nuk është EPUB thotë çfarë të bësh me skedarin tënd, pa "Provo përsëri", që nuk ndihmonte. Libri falas thotë ta heqësh nga rafti dhe ta shkarkosh përsëri.
- idete-23: kur libri nuk ka skedar, ose skedari nuk hapet, butoni kryesor është "Hap Bibliotekën" dhe pranë tij "Kthehu".
- tekstet-1, lexuesi-epub-13: këshilla e parë emërton butonin që shihet: "Prek «Gjithë fjalinë», pastaj zgjidh ku jeton." Kur butoni nuk është: "Kur fjalia është e zgjedhur e gjitha, prek ku jeton."
- lexuesi-epub-5: një zgjedhje mbi 1000 shkronja pritet te një fjalë e plotë, dhe shiriti e thotë: "Ruhen vetëm 1000 shkronjat e para."
- tekstet-7: "Nis te faqja e mëparshme, merret e tëra." në vend të "faqja para". Lexuesi i ekranit thotë "Para, faqja tjetër" dhe "Mbrapa, faqja e mëparshme".
- tekstet-16: "Prit anët" quhet tani "Hiq anët e bardha".
- tekstet-18 (pjesa e lexuesit): te lista e ideve lexuesi i ekranit nuk thotë më dy pika rresht.
- te-dhenat-2: gjatë leximit koha ruhet rreth çdo minutë, në të njëjtin rresht. Një telefon që fiket merr më vete një minutë, jo gjithë mbrëmjen.
- pamja-2: vendi i "1 ide" te koka është i zënë që në fillim, ndaj fjalia e parë e kapur nuk e lëviz më faqen. Vendi mban deri "99 ide" dhe zë sa zinte "1 ide": faqja nuk është kurrë më e ulët se më parë me një ide. Te 320 px me shkronjat më të mëdha "1 ide" dhe "Mbaro" rrinë bashkë në një rresht nën titull, djathtas.
- lexuesi-epub-18, pamja-9 (Përmbajtja): te ekranet e ngushta dhe me shkronja të mëdha fusha thotë "0 deri 100%" ose "1 deri 220", e tëra brenda fushës.
- pamja-10: mesazhi i një libri që nuk hapet rrëshqet kur shkronjat janë të mëdha; butonat arrihen gjithmonë.
- shpejtesia-11: kush ka fjali të kapura para se të dilte këshilla shënohet një herë; librat pasues nuk i lexojnë më të gjitha idetë sa herë hapen.
- karta e mbylljes thotë të njëjtën përqindje si koka e faqes (rregulli 200): 99,6% nuk quhet më 100%.

## Biblioteka

- biblioteka-1, hapat-1 (pjesa e Bibliotekës): fleta e çdo libri ka "E mbarova" dhe, kur libri quhet i lexuar, "Nuk e kam mbaruar". Karta e librit në dorë e ofron nga 95%. Vlen edhe për librat jashtë planit; unaza dhe Kremtimi vijnë njësoj. Pas prekjes del rreshti "«X» u shënua si i lexuar." Dy prekje të shpejta shënojnë një libër: faqja pret 450 ms, sepse libri tjetër zë të njëjtin vend.
- biblioteka-4, cilesimet-1: skedari i zgjedhur me + shkon te libri "Pa skedar" që e pret ("Skedari u shtua te «X».", me "Lexo"). Idetë dhe vendi mbeten te një libër i vetëm.
- biblioteka-8: i njëjti skedar me + nuk bën më "X (2)": "«X» është tashmë në raft.", me "Lexo".
- biblioteka-30: me + zgjidhen disa skedarë njëherësh ("Po shtohet skedari 3 nga 20…"). Një që dështon nuk i ndal të tjerët; në fund një fjali: "18 libra u shtuan në raft. 2 skedarë nuk u shtuan, sepse nuk janë PDF ose EPUB: «a.docx» dhe «b.zip»." Fjalia thotë më parë sa dhe pse, me dy emra më së shumti (i gjati shkurtohet në mes), zë deri një të tretën e ekranit dhe mbyllet me ×. Në Android një skedar që nuk lexohet dot (Drive pa internet) nuk e humb më gjithë zgjedhjen: të tjerët hyjnë, dhe ai quhet me emër, me "Ruaje në telefon, pastaj provo përsëri."
- biblioteka-16, biblioteka-17, tekstet-5: pyetja para heqjes thotë vetëm çfarë është e vërtetë për atë libër, humbja e para: "Vendi ku e le (72%) nuk ruhet."; libri falas "Mund ta shkarkosh përsëri te «Libra falas»."; skedari yt "Skedari yt në telefon nuk preket."; fjalitë përmenden vetëm kur ka.
- biblioteka-34: rreshti për gjënë e fundit, i kuq ose jo, ikën sapo hapet fleta e një libri, dhe mbyllet me ×.
- guaska-2 (pjesa e Bibliotekës): kush e mbyll vendin ndërsa libri po shtohet, e merr fjalën te figura (`onLajmi`), edhe kur dështon, me emrin e skedarit. Njësoj një skedar nga një aplikacion tjetër i lënë me butonin mbrapa; kur shkoi te një libër që e priste: "Skedari u shtua te «X»."
- guaska-9: nën librin në dorë "Rafti" thotë "5 të tjerë", jo "5 libra".
- hapat-11 (Biblioteka): "«X» u vendos te Mendja · Qetësia." shihet nën kokë, jo vetëm dëgjohet. Njësoj "Skedari u shtua te «X»." dhe "«X» u shkarkua dhe është gati." pas fletës së librit.
- hapat-23: "Anulo" te pyetja e heqjes e mbyll fletën, si te vendet e tjera.
- tekstet-15 (Biblioteka): butoni ⋯ quhet "Më shumë për «X»"; libri pa skedar "Prek për të shtuar skedarin."
- pamja-1, pamja-3 (Biblioteka, titulli dhe autori, skedari nga jashtë): "Anulo", "Mbyll", "Ruaj" dhe gabimi rrinë te `fundi`, dhe çdo hap nis nga kreu (`hapi`). "Shkruaj titullin e librit." del te vetë fusha, në vend të emrit të saj. Në telefon shumë të ulët me shkronja shumë të mëdha (lartësia pjesëtuar me shkronjat nën 360) "Anulo" dhe "Ruaj" rrjedhin poshtë fushave, që të shihet çfarë po shkruhet.
- pamja-4: te vendet bosh figura e madhe del vetëm nga 900 pikë lartësi; me shkronja nga 1,15 mbi telefon më të ulët, dhe në çdo telefon nën 600 pikë, nuk del fare, që butoni të shihet.
- pamja-17: rreshti "Plani i zhvillimit" te Biblioteka bosh ka të njëjtën kolonë 608 px si faqja, edhe në tablet.
- pamja-13 (shenja "Po hapet libri…"): rri mbi shiritin e telefonit.
- Rregulli 206: `libri` te Biblioteka e hap fletën e atij libri një herë.
- "Ruaje skedarin në telefon, pastaj shtoje te Biblioteka" del vetëm kur aplikacioni tjetër nuk e dha skedarin, jo kur libri është i kyçur, i madh ose telefoni plot.

## Libra falas, Plani dhe fushat

- biblioteka-6, guaska-4, hapat-6: Një libër falas që e nise vazhdon të shkarkohet kur largohesh: te Libra falas, te Plani dhe te fusha shihet "Po shkarkohet…" kudo që shkon, dhe në fund vendi thotë "«X» u shtua në raft." me "Lexo". Te Plani "Shkarko" dhe pastaj "Hape fushën" nuk e humb më librin: fusha e tregon lart që po vjen dhe libri vendoset aty.
- biblioteka-20: Pranë çdo shkarkimi ka "Ndalo", vetëm për atë libër. Dy prekje të shpejta te "Shkarko" nuk e ndalin atë që sapo nisi: butoni që zë vendin e një tjetri nuk dëgjon prekje për një çast (rregulli 209), në të dyja drejtimet, edhe te kartat e Planit.
- biblioteka-10: Kërkimi te Libra falas shikon edhe raftin tonë, menjëherë dhe pa internet ("Nga rafti ynë"): "Seneka", "Ciceroni" dhe "Naim" e gjejnë librin. Bosh, një buton çon te burimi tjetër ("Kërko te Wikisource"). Çfarë po bën burimi thuhet mbi librat tanë, pa rrëshqitur: "Po kërkohet te Gutenberg…", pastaj "U gjetën 12 libra te Gutenberg.", ose gabimi me "Provo përsëri", ose përgjigjja bosh.
- tekstet-12: Kërkimi bosh thotë çfarë u kërkua dhe çfarë të provosh: "Asnjë libër me «X» te Gutenberg. Provo mbiemrin e autorit ose titullin në anglisht."
- biblioteka-19, te-dhenat-5: Kur lista është prerë, në fund shkruhet "Këta janë 32 të parët. Shto një fjalë që ta ngushtosh.", dhe dëgjohet. Një listë pak më e shkurtër (nga 16 libra) thotë "Mund të ketë edhe të tjerë. Shto një fjalë që ta ngushtosh.", sepse burimi numëron edhe librat që nuk i tregojmë (me zë, pa EPUB).
- biblioteka-18, guaska-3, hapat-10: Pas "Lexo" dhe "Mbaro", Libra falas rri siç u la: fjala, burimi, rezultatet dhe vendi në listë, pa pyetur sërish rrjetin. Libri i sapo shkarkuar thotë "Lexo". Edhe kur kërkimi nuk kishte mbaruar ose kishte dështuar: librat tanë rrinë, me arsyen dhe "Provo përsëri" sipër tyre.
- biblioteka-12: Një libër falas i gjetur me kërkim dhe i hequr nga rafti ka sërish "Shkarko" te fusha dhe te Plani.
- biblioteka-14: Datat e një viti tjetër e thonë vitin te Plani dhe te fusha ("I lexuar · 12 dhj 2025").
- biblioteka-15: Kur mbaron shkarkimi i parë nga Plani, fjalia "«Meditations» u shtua në raft dhe te Mendja." dhe "Lexo" mbeten, edhe pse karta ikën. Në një telefon të vogël ose me shkronja të mëdha kjo fjali (te Plani, te fusha dhe te Libra falas) rrëshqet bashkë me faqen, dhe faqja kthehet në krye kur vjen, që lista të mos humbasë vendin.
- biblioteka-22: Titulli dhe autori i një libri për më vonë presin kur fleta mbyllet pa dashje; "Mbrapa" i heq.
- biblioteka-23: "Ndrysho titullin" te fleta e një titulli për më vonë.
- biblioteka-24: Fusha në mjegull thotë "kthjellohet me librin e parë"; sjellja është e njëjtë (kur hiqet libri i fundit, mjegulla kthehet), dhe tani shpjegimi thotë të vërtetën.
- biblioteka-27: Një libër falas që është tashmë në raft ka "Vendose këtu", pa shkarkim të dytë.
- biblioteka-28: "Nga rafti" bosh, ose me të gjithë librat të vendosur, ka "Shto nga telefoni": skedari shkon drejt e te ajo nënndarje.
- Fusha, një libër i nisur te Libra falas pa vend: kur vjen, fusha thotë "«Minor Dialogues» u shtua në raft. Vendose këtu nga «Shto», «Nga rafti»."
- biblioteka-32, pamja-3: Çdo hap i fletës nis nga kreu.
- biblioteka-33: "Ky libër nuk gjendet më te Gutenberg." kur burimi nuk e ka më; "Provo përsëri" shihet vetëm ku ndihmon.
- hapat-5: Te fleta e një titulli pa libër: "Zgjidh librin nga rafti"; vendi mbetet, merr librin. Kur skedari i zgjedhur nga telefoni është një libër që ka vendin e vet, thuhet vetëm ku është: "«Meditime» ka tashmë një vend te Mendja · Qetësia."
- hapat-11: Kur një libër hiqet, zhvendoset ose lidhet, fusha e thotë në një rresht nën kokë, deri te veprimi tjetër.
- E mbarova: te Plani karta "Je te fundi i «X»." ka "E mbarova"; te fleta e librit "E mbarova" dhe "Nuk e kam mbaruar". Kur nuk u ruajt, lexuesi i ekranit dëgjon "Provo përsëri: E mbarova «X»".
- te-dhenat-4: Titujt nuk kanë më shenja katalogu ("Peter Pan: Peter and Wendy"), dhe autorët lexohen "H. G. Wells", "Leonardo da Vinci", "Augustine of Hippo". Librat që janë në raft mbajnë emrin e vjetër; ndreqen me "Ndrysho titullin".
- te-dhenat-10: Një libër i madh në lidhje të ngadaltë nuk pritet më te dy minutat: vazhdon sa kohë vjen diçka, dhe ndalet pas gjysmë minute heshtje. Koha kur telefoni flinte nuk numërohet.
- tekstet-15: Tri pikat te fusha quhen "Më shumë për «X»".
- tekstet-23: "Nuk u shkarkua" në vend të "Nuk erdhi"; "kthjellohet" në vend të "hapet" për mjegullën.
- pamja-1: "Anulo" dhe "Mbrapa" rrinë poshtë asaj që rrëshqet te të gjitha fletët e fushës; edhe pyetja për heqjen.
- pamja-9: Fusha e autorit thotë "Autori", dhe poshtë saj "Autori mund të mbetet bosh.", që nuk pritet me shkronja të mëdha.
- pamja-19, pamja-23: Titujt e grupeve te Libra falas kanë madhësinë e titujve të tjerë, dhe në shfletues vija e fokusit ndjek formën e fushës.

## Thesari

- idete-3, hapat-9, guaska-5: Pas "Hap te libri" dhe "Mbaro", Thesari hapet te fjalia nga e cila u hap libri, edhe 300 fjali poshtë, me të njëjtin vend dhe të njëjtin kërkim, edhe kur te libri u kapën fjali të reja. Pa libër, ose me filtër a kërkim tjetër, lista nis nga kreu si më parë.
- idete-5: Kur një fjali e ndrequr del nga lista që po shihet, nën vendet shkruhet pse: "U ruajt. Tani është te Duart." ose "U ruajt. Nuk ka më fjalën që kërkove." E njëjta gjë kur ndryshohet shënimi me të cilin u gjet.
- idete-22: Pika, presja, thonjëzat dhe viza rreth një fjale nuk e pengojnë kërkimin ("rrugë. ", "Aureli - Meditime"). Vetëm shenja është njësoj si asgjë e shkruar. Një emoji te shënimi dhe "C++" gjenden si çdo fjalë tjetër.
- idete-26: "Dërgoje" vë “ ” rreth një fjalie që ka vetë « ». Fjalët e librit nuk preken.
- hapat-12, idete-4: "Anulo" rri poshtë asaj që rrëshqet te të gjitha fletët e Thesarit. "Ruaj" dhe "Hiqe" rrinë gjithmonë krah tij, me çdo madhësi shkronjash dhe me tastierën lart. Në ekranet e ulëta (nën 600) zgjedhjet kanë një rresht të fjalisë sipër, që "Hiqe" të shihet.
- hapat-13: Një prekje mbi fjalinë hap zgjedhjet e saj. Mbajtja shtypur dhe tri pikat punojnë si më parë. Prekja e dytë e një dyshi nuk zgjedh asgjë: çdo fletë e Thesarit, çdo hap i saj dhe lista pas mbylljes nuk marrin prekje në 350 ms e para.
- hapat-24, tekstet-2: Thesari bosh thotë gjestin e vërtetë: "mbaj shtypur një fjalë, prek «Gjithë fjalinë» dhe zgjidh ku jeton".
- hapat-25: Fusha e kërkimit thotë "Fjali, libër ose autor".
- tekstet-3: `dataMeVit` e jep vitin kur nuk është ky; te Thesari ishte në rregull, vendet e tjera janë te pjesët e veta.
- tekstet-14: Një vend pa fjali thotë "Ende asnjë fjali te Koka.", si figura.
- tekstet-15, pamja-15: Tri pikat e çdo fjalie quhen "Më shumë për «fjalët e para…»".
- tekstet-18: Lexuesi i ekranit nuk dëgjon më dy pika njëra pas tjetrës dhe as pikën e mesit; vendet thuhen "Koka, 2 fjali".
- tekstet-19 dhe rregulli 210: Thesari bosh ofron "Vazhdo «X»" kur ka libër në dorë, përndryshe "Hap Bibliotekën". Fjalët për Rrugën pa asnjë fjali janë gati te `kopjaBosh.ts`.
- tekstet-20: Para heqjes: "Ta heq këtë fjali bashkë me shënimin tënd? Nuk kthehen më.", edhe kur shënimi nuk ishte ruajtur ende. Pas heqjes thuhet me zë "Fjalia u hoq."
- pamja-14: Para heqjes shihen katër rreshta të fjalisë; me shkronja të mëdha në një telefon të ulët dy, që pyetja dhe të dy butonat të shihen të plotë.
- pamja-16, pamja-23: Fusha e kërkimit ka anë që duket (3,5:1), dhe në shfletues vija e fokusit ndjek formën e saj.

## Sot dhe Historia

- hapat-2: "Zhbëj" rri te rreshti i titullit "Ideja e ditës", dhe vendi i tij ruhet që në fillim, me çdo madhësi shkronjash: butonat nuk lëvizin as kur vjen, as kur ikën. Me shkronja të mëdha, "Kthehet nesër." dhe "Zhbëj" zënë për pesë sekonda vendin e "2 nga 5", nën titull. "E mbaj mend" dhe "Përsërite" duken të tëra edhe nga ideja e dytë e tutje. Fjalia ka tri madhësi (26, 22, 19) sipas gjatësisë, gjerësisë së ekranit dhe shkronjave të telefonit.
- hapat-3, idete-6: pasi ndërron fjalia, asnjë buton i kartës, as "Zhbëj" e "Edhe pak", nuk dëgjon prekje për 450 ms. Me lexues ekrani nuk ka pritje. Një prekje e dytë pas 700 ms nuk bie më mbi "Zhbëj".
- hapat-22: në vend të "Përgjigjja u ruajt." thuhet "Kthehet nesër." ose "Kthehet më 3 jan.", edhe me zë.
- hapat-21: titulli "Java" me shigjetë hap "Historia e leximit"; rreshti poshtë mbetet.
- idete-7: fjalia tjetër shihet nga kreu, edhe pas "Zhbëj", kur faqja ishte rrëshqitur poshtë.
- idete-20: shënimi yt del nën dy butonat, me shkronja të pjerrëta, dhe dëgjohet bashkë me fjalinë.
- idete-21: në telefon me lartësi 844 ose 852, me gjysmë flete, butonat duken deri rreth 190 deri 200 shkronja; me fletë të plotë edhe me 268. Kur fjalia është më e gjatë, Sot hapet i plotë.
- idete-8: leximi mbi mesnatë ndahet edhe te javët, muajt dhe numrat e Historisë.
- idete-17: ditët rresht numërohen nga seanca e parë, jo nga 400 ditë pas.
- idete-18: "Java" te Sot dhe "Këtë javë" te Historia thonë të njëjtin numër.
- idete-19: nga qëllimi e lart, Sot thotë "35 min · qëllimi u arrit", rreshti te Rruga "35 min".
- te-dhenat-6: kur telefoni është plot, përgjigjja, "Zhbëj" dhe qëllimi e thonë shkakun. Gabimi rri te rreshti i titullit, që butonat të mos lëvizin; kur titulli s'duket, del mbi butonat. Pranë gabimit të një përgjigjeje nuk rri "Zhbëj": ai do të kthente përgjigjen e mirë para saj.
- tekstet-8: "Guri yt": "Diamanti kërkon të paktën 44 pika, afërsisht njësoj te katër vendet. Ke 43."; "Guri merr ngjyrë pas 24 pikash, kur një vend kryeson. Ke 23."; "Kristali vjen me pikën e 17-të: duhen edhe 10 pika."
- tekstet-10: "E mësove. Fjalia mbetet te Thesari."; me shkronjat më të mëdha, ku nuk nxihet në dy rreshta, shihet vetëm "E mësove." dhe pjesa tjetër dëgjohet me lexues ekrani.
- tekstet-18: rreshtat e Historisë dëgjohen "Meditime, 1 orë 5 min, 2 ide", pa pikën e mesit.
- tekstet-23: "Të tjerat dalin vetë, në ditët në vazhdim."; "Nuk u zhbë. Provo përsëri."
- shpejtesia-10: Historia vizaton së pari grafikun, numrat dhe 12 muajt e fundit; të tjerët shtohen vetë menjëherë pas.
- Rregulli 209: "Anulo" te "Qëllimi ditor" rri vetëm te fundi i fletës. Gabimi del mbi zgjedhjet dhe rrëshqet bashkë me to, që zgjedhjet të arrihen edhe me shkronja të mëdha.

## Rruga dhe veprimet

- idete-3 (Rruga): pas "Hap te libri" dhe "Mbaro", Rruga hapet te i njëjti gur i hapur dhe te i njëjti vend i faqes. Gurët, veprimet e sapo shënuara dhe fjalitë e hapura rrinë siç ishin, edhe kur sapo shënove veprimin e fundit të atij libri. Nga figura nis gjithmonë nga kreu.
- idete-9: te "Për këtë javë" dalin të parat ato të sotmet dhe të ditëve që vijnë, pastaj ato që afati u kaloi, më e fundit e para.
- idete-10: një veprim shihet një herë në hapje. Guri i parë hapet vetë vetëm kur "Për këtë javë" është bosh.
- idete-11, tekstet-3 (Rruga): "afati ishte më 18 dhj 2025": viti del kur nuk është ky; njësoj te çipi "Deri më 20 dhj 2025". Një ditë që vjen së shpejti mbetet pa vit ("deri më 3 jan").
- idete-12: afati mbetet e njëjta ditë kur telefoni kalon në një orë tjetër (Greqi, Londër).
- idete-13: "Sot" është dita kur prek "Ruaj", edhe kur fleta mbeti hapur gjithë natën.
- idete-14, hapat-7: të dielën "Këtë javë" mbaron të dielën tjetër (kontrata); Rruga thotë "deri më 3 jan" dhe e fut te "Për këtë javë" të hënën.
- idete-19 (Rruga): pasi arrihet qëllimi, rreshti "Sot" thotë "35 min", jo "35 nga 20 min".
- idete-25, pamja-14 (Rruga): fjalia pas një veprimi shihet me tri rreshta; vetëm kur vazhdon më tej, një prekje e hap të tërë në vend, një tjetër e mbyll; mbetet e hapur edhe pasi rrëshqet larg dhe kthehesh.
- hapat-18: "Ktheje në veprim" thotë kur fjalia ka tashmë një veprim: "Ka tashmë: «Pesë minuta lexim…» dhe 1 tjetër."
- hapat-20, tekstet-19 (Rruga): pa asnjë fjali, Rruga bosh ofron "Vazhdo «Meditime»", ose "Hap Bibliotekën" kur s'ka libër në dorë.
- te-dhenat-6 (Rruga): kur telefoni është plot, edhe heqja e një veprimi e thotë shkakun.
- te-dhenat-9, shpejtesia-8: Rruga vizaton vetëm rreshtat pranë ekranit; "Si shkoi?" hapet sapo shënohet veprimi, pa pritur listën; shkrimi në të nuk rivizaton asgjë prapa. Me 200 libra dhe 600 veprime, procesor 4 herë më i ngadaltë (ueb): hapja 3,1 s → 1,0 s, fleta 2,0 s → 0,3 s, një shkronjë 374 ms → 17 ms.
- te-dhenat-12 (Rruga): kur mesnata kalon me Rrugën hapur, "deri sot" bëhet "afati ishte më…" vetë, pa prekur atë që po shkruhet.
- tekstet-15 (Rruga): butoni ⋯ quhet "Më shumë për «…»".
- tekstet-18 (Rruga): "Guri i librit Meditime, 1 nga 2 të bëra"; përmbledhja lexohet pa pikën e mesit.
- pamja-1 (Rruga, "Ktheje në veprim"): "Anulo", "Hiqe", "Ruaj" dhe gabimi rrinë te `fundi`; çdo hap nis nga kreu.
- "Ktheje në veprim" dhe "Si shkoi?" me tastierën lart: fusha ku shkruan shihet gjithmonë. Kur vendi është i ngushtë (telefon i vogël ose shkronja të mëdha), fjalia del me një a dy rreshta, "Koka", "Ka tashmë…" dhe teksti i veprimit kalojnë nën fushën, dhe dy butonat rrinë krah për krah.

## Cilësimet, hapat e parë, ndihma

- cilesimet-6: Një prekje mbi orën e kujtesës hap 24 orët në një fletë; nga 20:00 te 07:00 shkohet me dy prekje. − dhe + mbeten për 15 minutat. Nën titull thuhet "Ora e zgjedhur: 20:00", sepse në një telefon të vogël rreshti i saj nis poshtë skajit. Njësoj te hapat e parë.
- cilesimet-6 (prekja e dytë): Dy prekje të shpejta mbi një orë, ose mbi "Anulo", mbyllin fletën dhe nuk prekin asgjë te faqja poshtë saj: qëllimi nuk ndryshon dhe asnjë kopje nuk niset. Njësoj për çdo fletë të Cilësimeve, dhe kur fleta hapet.
- cilesimet-7: Kush e lejon njoftimin te cilësimet e telefonit dhe kthehet, e gjen kujtesën të ndezur dhe pa fjalinë "Njoftimet nuk u lejuan". Telefoni nuk pyetet sërish.
- cilesimet-8, tekstet-3 (Cilësimet): Një kopje e një viti tjetër e thotë vitin: "Kopja e fundit: 26 dhj 2025".
- cilesimet-9: Gabimi i kopjes del nën titull. Pyetja "A u ruajt kopja?", përfundimi i rikthimit dhe kutia "Njoftimet janë të fikura" me butonin e saj sillen vetë në pamje, edhe me fletën gjysmë të hapur. Kur data nuk shënohet dhe gabimi e shtyn faqen poshtë, pyetja me butonat e saj sillet sërish në pamje.
- cilesimet-11: Një kopje bosh thotë "Kjo kopje është bosh."; një kopje vetëm me rreshta të dëmtuar thotë "Asgjë e re nuk u shtua." Asnjëra nuk quhet kopja e fundit.
- cilesimet-12: Një kopje e prerë në mes thotë "Kjo kopje është e paplotë ose e dëmtuar. Merre përsëri nga vendi ku e ruajte." Çdo skedar tjetër i gabuar merr përgjigje, dhe thuhet si nis emri i një kopjeje.
- cilesimet-13: Nën kopjen thuhet edhe çfarë nuk hyn: "As qëllimi i ditës, kujtesa dhe pamja nuk hyjnë: i vendos përsëri."
- cilesimet-15: Refuzimi i njoftimeve thuhet një herë, me butonin që ndihmon. Edhe pas refuzimit të parë në Android, kur telefoni mund të pyetet ende.
- cilesimet-16, tekstet-6: Rreshti i privatësisë dhe ndihma thonë se të dhënat ruhen në telefon dhe, kur është e ndezur, te kopja që bën vetë telefoni (Google ose iCloud).
- cilesimet-17: Pyetja "A u ruajt kopja?" është ende aty kur Cilësimet mbyllen e hapen përsëri, derisa të marrë përgjigje. Mbahet vetëm sa kohë aplikacioni është hapur. Ikën edhe kur rikthehet një kopje po aq e re: ajo merr vendin e saj. Një "Po" e vonuar nuk e kthen kurrë datën mbrapa.
- cilesimet-18: Kur data e kopjes nuk shënohet dot, pyetja mbetet dhe sipër thuhet "Data e kopjes nuk u shënua." me arsyen.
- cilesimet-20: "Çdo ditë rreth orës 20:00", sepse Android-i mund ta sjellë pak më vonë.
- cilesimet-21: Skedari i gabuar e tepër i madh nuk lë më një kopje të vetën në telefon.
- cilesimet-22: Te hapi i fundit i hapave të parë është "Kam një kopje", që hap Cilësimet te "Rikthe nga një kopje".
- hapat-26: Hapat e hapur përsëri nga Cilësimet janë tre dhe mbarojnë me "Mbyll".
- cilesimet-25: Ndihma, shqip dhe anglisht, thotë edhe për vendet si listë, disa skedarë njëherësh, librat e kyçur, "E mbarova", "Pamja e figurës" dhe çfarë vendoset sërish në një telefon të ri. Shënimet për rishikimin përmendin "Gjithë fjalinë" dhe "Pamja e figurës".
- pamja-5: Te hapi 2 të pesë vendet duken mbi "Vazhdo" në 360x640. Kur diçka mbetet poshtë (telefon më i vogël, shkronja të mëdha), teksti zbehet dhe del një shigjetë.
- pamja-7: "Përqendrim" mbetet një fjalë e plotë me shkronja të mëdha.
- pamja-20: Pikat e hapave rrinë në mes.
- tekstet-2, hapat-24 (hapi 1 dhe dyqanet): "mbaj shtypur një fjalë të saj, prek «Gjithë fjalinë» dhe zgjidh ku jeton".
- tekstet-9: "1 libër është pa skedar: hape te Biblioteka për ta shtuar."
- tekstet-21: Teksti i dyqanit thotë gjestin e vërtetë, dhe që figura merr ngjyrë me çdo fjali që kap.
- tekstet-23 (Cilësimet, Pamja, hapat): "Gjendja e zgjedhur vlen derisa të lexosh përsëri.", "Kopja mban listën e librave… Vetë skedarët nuk hyjnë", "S’ka problem."
- tekstet-24 (Cilësimet, hapat): apostrofi i njëjtë kudo.
- te-dhenat-7: Në një telefon plot, "Ruaj një kopje" thotë sa vend duhet liruar, dhe skedari i gjysmuar fshihet.
- Rikthimi: kur një libër i planit ka tashmë një vend tjetër në këtë telefon, përfundimi thotë "1 libër u la te vendi që ka tani në këtë telefon.".
- Versioni 1.23.0 te dyqanet: "Çfarë ka të re" është gati te `dyqanet/tekstet.js`, 448 shkronja (kufiri i Play është 500). Një provë e lexon numrin nga `package.json`: një version i ri pa tekstin e vet bie aty, jo kur dërgohet te dyqani.

## Figura, fletët dhe lajmet

- guaska-1: Dy prekje të shpejta te ✕, ose te figura mbi një fletë, e mbyllin vendin dhe nuk hapin asgjë tjetër pas tij. Njësoj me lëvizje të pakësuar.
- guaska-1, brenda vendit: Njësoj edhe kur brenda një vendi hapet një fletë, kalon te hapi tjetër ose mbyllet, dhe kur preket doreza. Dy prekje te ⋯ nuk shënojnë më "E mbarova", dy prekje te "Anulo" nuk hapin Libra falas, dy prekje te doreza nuk hapin një libër. Kur vendi ngrihet vetë për një fletë të lartë, prekjet presin edhe sa ai ndalet.
- idete-1: Butoni i kuq i një pyetjeje ("Hiqe") nuk dëgjon prekje në 350 ms e para. Prekja e dytë e një dyshi nuk heq më asgjë. Vlen për çdo buton të kuq të aplikacionit.
- pamja-1, hapat-12 (pjesa e fletës): Një fletë që nuk nxihet në gjysmën e ekranit e hap vendin e plotë vetë, një herë. Ajo që vendi vendos te `fundi` nuk rrëshqet kurrë. Kur lexuesi e ngushton prapë, mbetet e ngushtë. Një fletë që nxihet nuk e hap më vendin kur ndryshon hapin (te Thesari, "Ktheje në veprim").
- pamja-3: Çdo hap i fletës nis nga kreu, dhe lexuesi i ekranit shkon te titulli i hapit të ri, pastaj te pyetja.
- pamja-13, pamja-18: Fletët arrijnë deri te buza e ekranit (jo më një shirit i errët poshtë), dhe butoni i fundit rri mbi shiritin e telefonit: te vendet, te lexuesi dhe te një libër që vjen nga jashtë.
- pamja-11: Prekja pak mbi dorezën e zmadhon vendin, nuk e mbyll. Doreza dhe sipër saj janë bashkë 48 pikë.
- pamja-6: Kur telefoni është i ngushtë dhe shkronjat pak më të mëdha, vlera e një rreshti zbret poshtë titullit.
- pamja-8: Dy butona krah për krah kanë të njëjtën lartësi, dhe "Provo përsëri" rri në një rresht te 320 pikë.
- pamja-16: Buza e fushave të shkrimit shihet (të paktën 3 me 1 kundrejt sfondit).
- guaska-2: Një libër ose skedar që mbaron pasi vendi u mbyll thuhet te figura ("«X» u shtua në raft."), dhe numri i librave ndryshon menjëherë. Edhe një dështim thuhet. Disa libra që mbarojnë bashkë thuhen me një numër ("3 libra u shtuan në raft."). Gjatë leximit lajmi pret. Kur titulli është i gjatë, shkurtohet titulli ("«On the Origin of Species By Means of…» nuk u shkarkua."), kurrë ajo që ndodhi me librin. Njësoj për një skedar të shtuar te një fushë e planit.
- guaska-3, idete-3, guaska-5: Pas librit, Libra falas, Rruga dhe Thesari marrin prapë vendin siç u la. Harrohet kur largohesh ndryshe.
- guaska-8: Kur rafti nuk hapet, te figura dhe te lista del "Rafti nuk u hap. Provo përsëri", jo një shtëpi si e zbrazët. Prekja çon te butoni që e hap sërish.
- guaska-6: Sa kohë lista zbehet, prekja te një rresht e hap atë vend; rreshtat nuk kërcejnë më.
- guaska-7, pamja-12: Kur fjalitë sillen rreth figurës, edhe emri i zgjedhur zbehet si tre të tjerët, ndaj fjalia mbi të lexohet. Te këmbët mbetet "2 fjali te Zemra."
- tekstet-8: Fjala për gurin nuk numëron më drejt një diamanti që nuk vjen: "Diamanti kërkon të paktën 44 pika, afërsisht njësoj te katër vendet. Ke 30." Kristali: "duhet edhe 1 pikë", "duhen edhe 8 pika".
- cilesimet-3, shpejtesia-1: Kur kyç telefonin me librin hapur, kujtesa e ditës riplanifikohet në atë çast, pa pritur hapjen e radhës.
- cilesimet-10: Qëllimi i zgjedhur te hapat e parë duket menjëherë te figura ("0 nga 10").
- te-dhenat-12 (figura): Kur kalon mesnata me aplikacionin hapur, drita mbi kokë, minutat dhe idetë kalojnë te dita e re.
- idete-21: Me një ide që pret, Sot hapet i plotë në ekranet më të ulëta se 820 pikë (ose me shkronja të mëdha), që "E mbaj mend" dhe "Përsërite" të shihen.
- Rregullat 206, 210, 211: libri pa skedar çon te fleta e tij në Bibliotekë; Thesari dhe Rruga marrin "Vazhdo «X»" ose "Hap Bibliotekën"; "Kam një kopje" e hapave të parë hap Cilësimet te kopja.

## Ruajtja, kopja dhe kujtesa

- biblioteka-2: një EPUB i prerë, bosh ose i dëmtuar nuk hyn më në raft: "Ky skedar EPUB është i dëmtuar ose nuk u shkarkua i tëri. Zgjidh një skedar tjetër." Vlen për +, për "Zgjidh një skedar tjetër", për një skedar nga një aplikacion tjetër dhe për librat falas ("Libri nuk u shkarkua i tëri. Provo përsëri."). Një EPUB i plotë me bajte të tepërta pas fundit nuk quhet i dëmtuar.
- biblioteka-7: një skedar i keq nuk e zëvendëson më atë të mirin: libri mbetet me skedarin dhe me vendin që kishte.
- biblioteka-9: një libër i blerë dhe i kyçur nga dyqani thuhet para se të hyjë në raft: "Ky libër është i kyçur nga dyqani ku u ble dhe nuk hapet këtu." Shkronjat e fshehura brenda një libri të hapur nuk quhen kyçje.
- biblioteka-3: libri i hequr dhe i shtuar përsëri kthehet te vendi i vet në plan, me "Lexo", edhe kur nuk ka asnjë fjali të kapur.
- biblioteka-11, hapat-5: një "Libër për më vonë" lidhet vetë me librin kur ky vendoset te e njëjta fushë me të njëjtin titull; nuk dalin më dy rreshta. Lidhja me dorë me një libër të raftit (`lidhVazon`) dhe ndryshimi i titullit e i autorit (`ndryshoVazon`) janë gati te të dyja depot.
- biblioteka-31: një skedar që e quan veten me hapësira i mban vizat: "Vetë-mbështetja" nuk bëhet më "Vetë mbështetja".
- biblioteka-25: rafti nis me librin që u lexua ose u shtua i fundit; libri i ri nuk bie më në fund pas një kthimi te ekrani.
- cilesimet-2: rikthimi nga një kopje mbi një libër që e shtove përsëri me dorë jep një libër, jo dy: fjalitë, vendi dhe koha e leximit shkojnë te ai që hapet. Vetëm për EPUB, me të njëjtin titull dhe autor, dhe vetëm kur ka saktësisht një në secilën anë. Kur te kopja atë libër e kishe mbaruar: po të mos e kesh hapur këtu, bëhet "I lexuar" me ditën e vet; po ta kesh hapur, lexon nga vendi i këtij telefoni, dhe mbeten unaza e tij te figura dhe rreshti "E mbarove më…" te Historia. Njësoj për një libër falas që e shkarkove para rikthimit.
- cilesimet-14: rikthimi numëron librat që mbetën te vendi i këtij telefoni edhe pse kopja ishte më përpara (`vendetELena`); një libër që këtu s’ka ende vend nuk numërohet, sepse merr vendin e kopjes.
- cilesimet-4: kujtesa numëron vetëm minutat e sotme: një lexim që nisi para mesnate nuk e quan më ditën të mbyllur.
- cilesimet-5: kujtesa e vjetër në listën e njoftimeve ikën kur hap aplikacionin.
- shpejtesia-9: kujtesat e ditëve të tjera nuk fshihen më para se të vihen të rejat; po të mbyllet aplikacioni në mes, asnjë ditë nuk humbet.
- shpejtesia-12: një libër i madh zhvendoset nga kujtesa e përkohshme, nuk kopjohet: nuk kërkon më dy herë vendin e vet.
- idete-2: idetë me "Përsërite" dalin të parat të nesërmen, jo pas pesë të tjerave.
- idete-16, te-dhenat-8: një ditë e shkruar nga një orë e gabuar nuk e mban më një ide larg për muaj, as një libër në krye të raftit.
- te-dhenat-1, idete-8 (pjesa e dosjes): kujtesa ndan leximin sipas ditëve si gjithë të tjerët (`sekondatSipasDites`); asgjë tjetër te `src/te-dhenat` dhe `src/kujtesa` nuk numëron ditë.
- tekstet-11, tekstet-12: gabimi i një skedari që nuk është kopje thotë çfarë të kërkosh: "Emri i kopjes nis zakonisht me «ngjyhja-kopje»."; "Hiqe" dhe gabimet e saj përdorin të njëjtën fjalë ("nuk u hoq").
