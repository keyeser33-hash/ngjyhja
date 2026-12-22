# Dyqanet: çfarë është gati dhe çfarë mbetet

Përgatitur më 22 dhjetor 2026. Kërkesat u lexuan atë ditë te faqet e Apple, Google dhe Expo; ndryshojnë shpesh, prandaj kontrollohen përsëri ditën e dërgimit. Asgjë këtu nuk është dërguar në asnjë dyqan.

## Ku është secila gjë

| Çfarë | Ku |
|---|---|
| Emri, nëntitulli, përshkrimet, fjalët kyçe, shënimet për rishikuesin | `dyqanet/tekstet.js` |
| Çfarë i dërgon Expo App Store-it (`eas metadata:push`) | `dyqanet/store.config.js` |
| Politika e privatësisë: shqip (edhe brenda aplikacionit), anglisht | `src/kontrata/privatesia.ts`, `dyqanet/privatesia-en.ts` |
| Faqja e ndihmës | `dyqanet/ndihma.ts` |
| Emri, kontakti dhe adresat e faqeve të pronarit (tani bosh) | `src/kontrata/botuesi.json` |
| Dy faqet publike, të ndërtuara nga tekstet më sipër | `node dyqanet/faqet.mjs` (`--provo <dosja>` për t'i parë pa emër) |
| Pamjet, ikona dhe pamja kryesore e Google | `dyqanet/pamjet/` |
| Ikonat e iPhone: e çelët, e errët, me tint | `assets/icon.png`, `assets/ios-ikona-e-erret.png`, `assets/ios-ikona-tint.png` |

## Çfarë jep pronari
1. Emrin që do të shfaqet si botues dhe një adresë kontakti. Të dyja bëhen publike.
2. Vendimin ku rrinë dy faqet publike (politika, ndihma). Duhet një adresë e hapur për të gjithë.
3. Llogarinë e Apple (99 dollarë në vit) dhe të Google Play (25 dollarë një herë), kur ta vendosë vetë.
4. Vendimin për burimin e librave (shih "Rreziku i hapur").

## Pas pagesës, iPhone
1. `src/kontrata/botuesi.json` plotësohet; faqet ndërtohen dhe nxirren në internet.
2. `eas build --platform ios --profile production`. Hera e parë bëhet me pronarin pranë: Expo kërkon hyrjen te Apple dhe krijon vetë certifikatat.
3. Prova në iPhone me TestFlight, me listën e provave.
4. `eas submit --platform ios`, pastaj `eas metadata:push`: tekstet, mosha dhe pamjet.
5. Te App Store Connect me dorë: etiketa e privatësisë, statusi si tregtar (rregulli i BE-së), kontakti i rishikuesit (emri, telefoni, emaili), çmimi. Pastaj "Submit for Review". Publikimi pas miratimit është me dorë (`automaticRelease: false`).

## Pas pagesës, Android
1. `eas build --platform android --profile production` jep skedarin `.aab`.
2. Krijohet aplikacioni te Play Console dhe plotësohen formularët më poshtë. Ngarkimi i parë bëhet me dorë, ose me `eas submit` pasi të krijohet çelësi i shërbimit (çelësi nuk futet kurrë në depo).
3. Llogaritë personale të reja: provë e mbyllur me të paktën 12 veta për 14 ditë rresht, para se të kërkohet publikimi.

## Përgjigjet e formularëve

**Etiketa e privatësisë te Apple:** "Data Not Collected". Apple quan "mbledhje" dërgimin jashtë telefonit që zhvilluesi ose partnerët e tij ta mbajnë. Fjalët e kërkimit shkojnë drejt te Gutendex dhe Wikisource, vetëm kur njeriu kërkon, dhe zhvilluesi nuk i sheh. Është gjykim yni; përgjigja më e kujdesshme do ishte "Search History, App Functionality, Not Linked".

**Data safety te Google:** mbledhje po, ndarje jo. Lloji: "App activity → In-app search history", sepse Google numëron çdo dërgim jashtë telefonit. Qëllimi: "App functionality". Me dëshirë, jo e detyrueshme. E koduar gjatë dërgimit: po (vetëm `https`). Kërkesë për fshirje: jo, sepse zhvilluesi nuk mban asgjë.

**Mosha te Apple:** çdo pyetje "asnjë", përveç alkoolit, armëve, frikës, temave të rritura, fjalëve të rënda dhe dhunës: "e rrallë ose e lehtë". Vetë aplikacioni nuk tregon asgjë të tillë, por kërkimi arrin çdo klasik në domen publik. "Unrestricted web access": jo.

**Te Google:** kategoria "Books & Reference"; mosha 13 vjeç e lart (nën 13 hyjnë rregullat për familjet); pa reklama; pa ID reklamash; "All functionality is available without special access"; jo lajme, jo shëndet, jo financa, jo qeveri.

**Eksporti (kodimi):** vetëm ai i telefonit (`https`), prandaj `usesNonExemptEncryption: false`.

## Pse kështu
- **Teksti shqip te vendi "English (U.K.)".** App Store nuk ka shqipen ndër gjuhët e përshkrimit; dyqani i Shqipërisë tregon së pari English (U.K.). Përshkrimi mbaron me një paragraf anglisht. Google Play e ka shqipen.
- **Vetëm iPhone, jo iPad.** Skena 3D kalon te pamja e saj e gjerë nga 900 pikë dhe figura del e vogël. iPad-i shtohet më vonë; po të ishte ndezur që tani, nuk hiqej më pas publikimit.
- **Imazhi i ndërtimit `sdk-58`, jo `latest`.** Për Android, `latest` ishte ende ai i SDK 57.
- **Pa njoftime nga serveri** (`enableRemoteNotifications: false`): kujtesa është vendore, dhe Apple nuk duhet të pyesë pse.
- **Pa leje për skedarët e telefonit:** zgjedhja e librit bëhet nga dritarja e vetë telefonit.

## Pamjet
Ekranet janë të vërteta, nga versioni i shfletuesit, me libra në domen publik. Vargjet e Naimit janë kopjuar fjalë për fjalë nga një transkriptim në internet; fjalitë e Mark Aurelit, Epiktetit, Emersonit, Thoreau-së dhe Franklinit janë përkthime tona nga anglishtja. Kur të ketë ndërtim në iPhone, krahasohen me telefonin dhe ndërrohen nëse ndryshojnë: Apple kërkon që pamjet të tregojnë aplikacionin në përdorim.

| Dosja | Madhësia | Për çfarë |
|---|---|---|
| `apple-6.9` | 1320 × 2868 | iPhone i madh |
| `apple-6.3` | 1206 × 2622 | iPhone i mesëm |
| `google` | 1080 × 1920 | telefon Android |
| `google-ikona-512.png`, `google-pamja-kryesore.jpg` | 512 × 512, 1024 × 500 | Google Play |

## Rreziku i hapur: librat nga Project Gutenberg
Faqja e Project Gutenberg thotë se është për njerëz, jo për programe, dhe kërkon që lidhjet të shkojnë te faqja e librit, jo te skedari. Aplikacioni e shkarkon skedarin drejt. Apple kërkon që përdorimi i një shërbimi tjetër të lejohet nga kushtet e tij (rregulli 5.2.2), prandaj kjo mund të sjellë refuzim ose bllokim. Para dyqaneve duhet një nga këto:
1. Librat e zgjedhur (9 nga Gutenberg) futen në aplikacion ose në një vend të pronarit; kërkimi i lirë hap faqen e librit në shfletues.
2. U kërkohet leje.
3. Mbeten vetëm Wikisource dhe librat që shton njeriu.
Rekomandimi: e para. Nuk është bërë, sepse ndryshon mënyrën si punon rafti falas.

## Kufij të njohur
- Android në tabletë dhe telefona që palosen: nga 900 pikë gjerësi figura del e vogël, si te iPad-i.
- "iPhone Duo" kërkon pamje të vetat nga prilli 2027 për ndërtimet me iOS 27.1.
- Asgjë nga këto nuk është provuar në një iPhone të vërtetë: projekti iOS u gjenerua dhe u lexua, por ndërtimi kërkon llogarinë.
