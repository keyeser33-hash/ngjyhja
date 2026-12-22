// Phase 9: the copy of the empty places (docs/DIZAJNI-faza-9.md, "Ekranet bosh"). Pure text, so a test can hold the words.
export const BOSH_THESARI = {
  titulli: 'Thesari pret fjalinë e parë',
  teksti: 'Kur lexon, mbaj shtypur një fjali dhe zgjidh ku jeton: Koka, Zemra, Barku ose Duart.',
  veprimi: 'Hap Bibliotekën',
} as const;

export const BOSH_RRUGA_E_RE = {
  titulli: 'Rruga nis me një veprim',
  teksti: 'Te Thesari, zgjidh një fjali dhe «Ktheje në veprim». Çdo veprim i kryer shton bojë te Duart.',
  veprimi: 'Hap Thesarin',
} as const;

export const BOSH_HISTORIA_E_RE = {
  titulli: 'Historia nis me leximin e parë',
  teksti: 'Çdo seancë leximi dhe çdo libër i mbaruar mblidhen këtu, javë pas jave.',
} as const;

export const BOSH_BIBLIOTEKA = {
  titulli: 'Rafti pret librin e parë',
  teksti: 'Shto një PDF ose EPUB nga telefoni, ose merr një libër falas. Skedari mbetet në telefonin tënd.',
  veprimi: 'Shto një libër',
  tjetri: 'Shiko librat falas',
} as const;
