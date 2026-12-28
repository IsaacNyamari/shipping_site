import type { Block, PageType } from '@eg/shared';

const blank: Block = {
  type: 'prose', heading: '', body: '', label: '', href: '', label2: '', href2: '', imageId: '', imageIds: [], visible: true, items: [],
};
const block = (patch: Partial<Block>): Block => ({ ...blank, ...patch });

export const prose = (heading: string, ...paragraphs: string[]) => block({ heading, body: paragraphs.join('\n\n') });
export const list = (heading: string, body: string, items: string[]) =>
  block({ type: 'list', heading, body, items: items.map((title) => ({ title, text: '', href: '' })) });
export const cards = (heading: string, items: [string, string][], body = '') =>
  block({ type: 'cards', heading, body, items: items.map(([title, text]) => ({ title, text, href: '' })) });
export const split = (heading: string, body: string, label: string, href: string) =>
  block({ type: 'split', heading, body, label, href });
export const cta = (heading: string, body: string, label: string, href: string) =>
  block({ type: 'cta', heading, body, label, href });
export const hero = (heading: string, body: string, label: string, href: string, label2: string, href2: string) =>
  block({ type: 'hero', heading, body, label, href, label2, href2 });
export const divisions = (heading: string, body: string) => block({ type: 'divisions', heading, body });
export const banner = (heading: string, body: string, label: string, href: string, imageId: string) =>
  block({ type: 'banner', heading, body, label, href, imageId });
export const gallery = (heading: string, imageIds: string[], body = '') => block({ type: 'gallery', heading, body, imageIds });
export const enquiry = (heading: string, body: string) => block({ type: 'enquiry', heading, body });

export interface SeedText {
  path: string;
  title: string;
  nav: string;
  intro: string;
  seoTitle: string;
  description: string;
  focus: string;
  secondary: string;
  blocks: Block[];
}

export interface SeedPage {
  key: string;
  type: PageType;
  en: SeedText;
  pt: SeedText;
}

export interface SeedDivision extends SeedPage {
  services: [en: string, enText: string, pt: string, ptText: string][];
}
