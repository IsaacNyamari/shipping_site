/*
 * Where each bundled photograph appears. Files and their sources, creators and licences are listed
 * in web/public/images/image-manifest.json. None of the stock photographs shows company premises or
 * assets; only the files under port-of-beira/ depict Beira.
 */

/** Main (header and card) photograph per page key. */
export const mainImages: Record<string, string> = {
  home: 'hero/international-cargo-shipping',
  about: 'company/silo-row',
  services: 'cargo/ship-at-quay',
  products: 'commodities/dried-beans-and-maize',
  logistics: 'logistics/stacked-containers',
  port: 'port-of-beira/macuti-lighthouse-beira',
  contact: 'shipping/container-yard-from-above',
  insights: 'agriculture/combine-at-sunset',
  'agricultural-commodities': 'agriculture/wheat-field',
  fertilizers: 'fertilizers/field-input-application',
  seafood: 'seafood/fresh-catch-in-crates',
  'import-export': 'cargo/container-yard-aerial',
  'freight-clearing': 'logistics/port-cranes-loading',
  'cargo-maritime': 'shipping/maritime-transportation',
  'oil-transport': 'oil-transport/oil-tanker-transportation',
  'contract-management': 'company/contract-signing',
  'general-merchandise': 'cargo/packaged-merchandise',
};

export const galleries: Record<string, string[]> = {
  'agricultural-commodities': [
    'commodities/wheat-grain-kernels', 'commodities/groundnuts-in-sacks',
    'commodities/assorted-dry-beans', 'commodities/grain-silos-and-trucks',
  ],
  fertilizers: ['fertilizers/white-granules', 'fertilizers/brown-granules', 'fertilizers/tractor-applying-inputs'],
  seafood: ['seafood/whole-fish-on-ice', 'seafood/prawns-on-ice', 'seafood/fresh-mussels'],
  'import-export': ['cargo/container-terminal', 'cargo/containers-on-quay'],
  'freight-clearing': ['logistics/road-freight-truck', 'logistics/container-loading-from-above'],
  'cargo-maritime': ['shipping/ships-at-container-cranes', 'shipping/bulk-carrier-at-sea'],
  'oil-transport': ['oil-transport/tanker-from-above', 'oil-transport/tankers-alongside'],
  'contract-management': ['company/document-review', 'company/signature-detail'],
  'general-merchandise': ['cargo/warehouse-racking', 'cargo/warehouse-aisles'],
  port: ['port-of-beira/beira-municipal-council', 'port-of-beira/beira-commercial-association', 'port-of-beira/beira-street-scene'],
};

export const sectionImages = {
  companyIntro: 'company/grain-storage-silos',
  globalTrade: 'shipping/container-ship-underway',
  beiraPort: 'port-of-beira/beira-port-mozambique',
  callToAction: 'backgrounds/container-ship-overhead',
  about: 'commodities/groundnuts-open-sack',
  logistics: 'logistics/forklift-warehouse',
};
