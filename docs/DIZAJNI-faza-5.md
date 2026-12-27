# Dizajni i fazës 5: Libra falas

Burimi: përmbledhja e pronarit, "Vendimet": "Librat falas: raft i kuruar në app plus kërkim i drejtpërdrejtë (Wikisource, Gutenberg)". Përkthimi në shqip me Claude kërkon një shërbyes me çelës dhe mbetet jashtë planit derisa pronari të vendosë (`docs/PLANI.md`).

## Parimi
Një libër i mirë duhet të jetë dy prekje larg: "Shkarko", pastaj "Lexo". Asnjë llogari, asnjë pagesë. Libri shkon te rafti si çdo libër tjetër dhe kapja e fjalive punon njësoj.

## Hyrja
- Te **Biblioteka**, nën kokë, një rresht: "Libra falas · Gutenberg dhe Wikisource" me shigjetë. Kur rafti është bosh, teksti poshtë thotë: "Rafti është bosh. Shto librin e parë ose merr një libër falas."
- Mbrapa nga "Libra falas" të kthen te Biblioteka.

## Ekrani "Libra falas"
- Koka "Libra falas".
- Fusha e kërkimit: "Kërko titull ose autor", me dy çipa poshtë saj: **Gutenberg** (i zgjedhur) dhe **Wikisource**. Kërkimi nis me "Enter" ose me butonin "Kërko". Pastrimi i fushës të kthen te rafti i kuruar.
- Pa kërkim: **rafti i kuruar**, në tetë grupe: "Në shqip" (Naim Frashëri, nga Wikisource), "Mendja e qetë", "Koha dhe puna", "Trupi dhe pushimi", "Njerëzit afër", "Paraja dhe tregtia", "Pushteti dhe qyteti", "Shqipëria dhe bota". Lista është te `src/kontrata/rafti.ts`; kush e shkroi dhe kush e përktheu çdo libër, me vitet, është te `docs/RAFTI.md`. Vetëm libra ku askush me fjalë brenda skedarit nuk ka vdekur pas 1955-s (domen publik edhe në Shqipëri, jo vetëm në SHBA). Deri te 1.5.0 grupet ishin katër.
- Çdo kartë: titulli (serif), autori · gjuha ("anglisht", "shqip"), rreshti shqip i përshkrimit (vetëm te të kuruarit), dhe një buton:
  - **Shkarko**;
  - gjatë shkarkimit: rrotullues dhe "Po shkarkohet…" (butoni i kartave të tjera mbetet aktiv: një shkarkim nuk bllokon tjetrin);
  - kur libri është në raft: **Lexo** (hap librin).
- Gjatë shkarkimit karta ka "Ndalo", dhe shkarkimi vazhdon kur largohesh (rregulli 204).
- Gabimi i një karte shfaqet brenda saj, me "Provo përsëri" (vetëm ku ndihmon) dhe "Hape faqen" (faqja e librit në shfletues, që njeriu ta shkarkojë vetë dhe ta shtojë me "Shto").
- Rezultatet: të njëjtat karta. Sipër tyre një rresht për burimin ("Po kërkohet te Gutenberg…", "U gjetën 12 libra te Gutenberg.") dhe "Nga rafti ynë"; në fund të një liste të prerë "Këta janë 32 të parët. Shto një fjalë që ta ngushtosh." Bosh: "Asnjë libër me «X» te Gutenberg. Provo mbiemrin e autorit ose titullin në anglisht.", me "Kërko te Wikisource" (1.23.0). Pa internet ose burim që nuk përgjigjet: "Nuk u lidh dot me Gutenberg. Kontrollo internetin dhe provo përsëri." me "Provo përsëri".
- Poshtë: "Librat vijnë nga Project Gutenberg dhe Wikisource. Rafti i zgjedhur ka vetëm libra në domen publik; për një libër të kërkuar, kontrollo ligjin e vendit tënd." (atribuim, pa logo).
- Kërkimi e mbyll tastierën; lista lë vend për të në iPhone. VoiceOver njofton fundin e çdo kërkimi dhe shkarkimi.

## Si shkarkohet
- Gutenberg: kërkimi te Gutendex; vetëm librat pa të drejta autori (`copyright: false`) që kanë EPUB. Skedari nga `www.gutenberg.org/ebooks/<id>.epub3.images`.
- Wikisource: kërkimi te `wikisource.org` (veprat shqip janë atje, s'ka `sq.wikisource.org`), vetëm faqet kryesore (pa "Titulli/Kapitulli"). Skedari nga WS Export (`lang=mul`, `page=`).
- Para depos: kufiri 40 MB (edhe nga `Content-Length`) dhe kontrolli që skedari është EPUB. Një faqe HTML (p.sh. kontrolli kundër robotëve i WS Export) refuzohet me: "Wikisource nuk e dha librin. Provo përsëri më vonë ose hape faqen."
- Depoja ruan `burimi` te libri (migrimi 4 → 5). I njëjti libër nuk shkarkohet dy herë.

## Çfarë nuk dihet ende [S]
- WS Export ka mbrojtje kundër robotëve (Anubis); nga ky mjedis u refuzua. Në telefon mund të kalojë ose jo: atëherë "Hape faqen" është rruga.
- Në versionin web, Gutenberg mund ta ndalojë shkarkimin (CORS). Aplikacioni i vërtetë është në telefon, ku ky kufi nuk vlen.
- Gutendex është shërbim falas i një personi; kur bie, kërkimi te Gutenberg tregon gabimin, ndërsa rafti i kuruar shkarkon drejtpërdrejt nga Gutenberg.

## Jashtë kësaj faze
Përkthimi në shqip; librat e shkurtër të përkthyer të plotë; kopertinat.
