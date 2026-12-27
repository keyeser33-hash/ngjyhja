# Ngjyhja

Reading-companion app for Android and iPhone (Expo, React Native, TypeScript). The owner, Andi, is not a programmer and works in Albanian: every report to him is in Albanian, outcome first.

## Read first
- `docs/KONTRATA.md`: who owns which folder, what each exports, the rules.
- `src/kontrata/`: shared types (scene messages, data model). Import from here; never redefine.
- `docs/MESIMET.md`: mistakes log. Add to it; read it before repeating a kind of work.

## Rules that hold everywhere
- Expo SDK is newer than model knowledge. Read the versioned docs (`https://docs.expo.dev/versions/v58.0.0/`) before using an Expo API, and add packages only with `npx expo install` so versions match the SDK.
- Only the orchestrator edits `package.json`, `app.json`, `App.tsx`, `metro.config.js` and `src/kontrata/`. Each other folder has one owner (see the contract).
- Interface copy is Albanian. Identifiers are Albanian without diacritics.
- The 3D scene (`assets/skena/ngjyhja-bota.html`) is embedded as it is and never edited here without the owner's go-ahead. Sixteen edits so far, all with it: gold seams also on the stone (20 Dec 2026); the complete figure, part 2 (22 Dec 2026): posture, clear ink in ice, rings of gold for finished books; ink that only grows and both hands (24 Dec 2026); the real body in clear water (25 Dec 2026); its weak points: fingers, face, ice, sea (25 Dec 2026); ice glints, mist, moon path, light form (25 Dec 2026); photographed skies, CC0 (25 Dec 2026); the scanned rock, CC0 (25 Dec 2026); the sea as thousands of waves, granite up close, the ink's light on the rock, clouds that move (27 Dec 2026); poured gold, the stone seen through the water, ink in threads (27 Dec 2026); a head of clear water, ripples before the rock (27 Dec 2026); moonlit water, foam at the stone, wisps in the head, gold in arcs (27 Dec 2026); a clearer body, calm ink, breaks in the rock mended with gold (27 Dec 2026); a face that bends the light, gold as metal, foam at the lip of the rock, sea light on its shaded side (27 Dec 2026); ripples in two sizes before the rock, light gathered on the stone (27 Dec 2026); less milk in the body, gold that runs as a break, a horizon without a seam (27 Dec 2026) (`docs/KONTRATA.md` rules 3, 110 to 115, 143 and 146 to 199 and 300 to 309).
- Nothing that spends money, publishes to a store or deletes user data without the owner's go-ahead.
- One command checks everything: `npm run kontroll` (type check, then tests).

## Marks used in reports to the owner
[D] stated in a document (name the section), [S] judgement, [V] checked with a tool in this session. Footer: "Prodhuar nga Claude (AI); rishikohet nga Andi".
