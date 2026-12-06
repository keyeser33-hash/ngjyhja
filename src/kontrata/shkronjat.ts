// Contract: phase 9, the app's fonts. Owner: orchestrator. Literata (SIL Open Font License 1.1, the owner's choice on 6 Dec 2026).
// App.tsx loads these before the first screen; the names are the families in tema.ts SHKRONJA.
// One import per weight: the package root requires all 16 weights (3.9 MB), and Metro would bundle every one of them.
import { Literata_400Regular } from '@expo-google-fonts/literata/400Regular';
import { Literata_400Regular_Italic } from '@expo-google-fonts/literata/400Regular_Italic';
import { Literata_600SemiBold } from '@expo-google-fonts/literata/600SemiBold';

export const SHKRONJAT = { Literata_400Regular, Literata_600SemiBold, Literata_400Regular_Italic };
