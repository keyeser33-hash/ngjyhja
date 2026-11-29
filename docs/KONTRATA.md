# Kontrata e fazës 0

Ky skedar është burimi i së vërtetës për ndarjen e punës. Ndryshohet vetëm nga orkestruesi.

## Dosjet dhe pronarët

| Dosja | Pronari | Çfarë mban |
|---|---|---|
| `App.tsx`, `index.ts`, `app.json`, `metro.config.js`, `package.json` | orkestruesi | Hyrja, rregullimet, varësitë. Agjentët nuk instalojnë paketa; i kërkojnë te orkestruesi. |
| `src/kontrata/` | orkestruesi | Llojet e përbashkëta: mesazhet me skenën, modeli i të dhënave. |
| `src/bota/` | `ekranet` | Skena 3D brenda aplikacionit, ura e mesazheve, rreshti i diagnostikës. |
| `src/lexuesi/` | `lexuesi` | Hapja e PDF dhe EPUB, kalimi i faqeve, zgjedhja e një fjalie. |
| `src/te-dhenat/` | `te-dhenat` | Bosh në fazën 0. |
| `__tests__/`, `jest.config.js`, skriptet e testimit | `testuesi` | Testet dhe komanda e vetme `npm run kontroll`. |
| `assets/skena/ngjyhja-bota.html` | askush | Skena, versioni 9. Nuk ndryshohet. |
| `assets/logo/` | askush | Logoja përfundimtare. |

## Çfarë eksporton secila dosje

- `src/bota/index.ts`: `export function EkraniBota(): JSX.Element`
- `src/lexuesi/index.ts`: `export function EkraniLexuesi(): JSX.Element`

`App.tsx` i tregon të dy me një ndërrues të thjeshtë. Asnjë dosje nuk importon nga tjetra; të dyja importojnë vetëm nga `src/kontrata/`.

## Rregulla

1. Tekstet e ndërfaqes në shqip. Emrat në kod në shqip pa shkronja të veçanta.
2. Aplikacioni duhet të punojë në Android, iPhone dhe në ueb (ueb-i përdoret për kontroll në hapësirën e punës).
3. Skena futet siç është. Ura bëhet nga jashtë (skript i injektuar ose mbështjellës), jo duke ndryshuar skedarin e skenës.
4. Çdo vend ku të çon një gjest hapet edhe me një buton të dukshëm.
5. Respektohet cilësimi i telefonit për lëvizje të reduktuar.
6. Asnjë çelës, fjalëkalim ose e dhënë personale në kod.
7. Çdo gabim dhe rregulli që mëson shkon te `docs/MESIMET.md`.
