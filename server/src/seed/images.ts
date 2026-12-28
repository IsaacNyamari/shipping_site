/*
 * Freely licensed photographs from Wikimedia Commons, imported by `npm run images:import`.
 * Alt text describes what is actually shown. None of these may be presented as the Port of Beira
 * unless it is: the only Beira item here is a historical nautical chart. Add genuine Beira
 * photographs through the media library.
 */
export interface SeedImage {
  file: string;
  altEn: string;
  altPt: string;
  /** Page keys that receive this as their main image when they have none. */
  pages: string[];
}

export const seedImages: SeedImage[] = [
  {
    file: 'File:Corn grains.JPG',
    altEn: 'Close view of dried yellow maize kernels',
    altPt: 'Grãos de milho amarelo seco vistos de perto',
    pages: ['agricultural-commodities'],
  },
  {
    file: 'File:Aahus port container terminal.JPG',
    altEn: 'Containers being handled at the port terminal in Åhus, Sweden',
    altPt: 'Movimentação de contentores no terminal portuário de Åhus, Suécia',
    pages: ['logistics', 'cargo-maritime'],
  },
  {
    file: 'File:Aarhus container terminal.jpg',
    altEn: 'Stacked containers and cranes at the Aarhus container terminal, Denmark',
    altPt: 'Contentores empilhados e gruas no terminal de Aarhus, Dinamarca',
    pages: ['import-export', 'freight-clearing'],
  },
  {
    file: 'File:Admiralty Chart No 1003 Approaches to Porto de Beira, Published 1951.jpg',
    altEn: 'Nautical chart of the approaches to the Port of Beira, published in 1951',
    altPt: 'Carta náutica de 1951 dos acessos ao Porto da Beira',
    pages: ['port'],
  },
];
