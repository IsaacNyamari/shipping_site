import type { SitePayload } from '@eg/shared';
import { createContext, useContext } from 'react';

export const SiteContext = createContext<SitePayload | null>(null);

export function useSite() {
  const site = useContext(SiteContext);
  if (!site) throw new Error('Site context is missing');
  const t = (key: string) => site.messages[key] ?? key;
  return { site, t, locale: site.locale };
}

export const formatDate = (iso: string, locale: string) =>
  new Intl.DateTimeFormat(locale === 'pt' ? 'pt-MZ' : 'en-GB', { dateStyle: 'long', timeZone: 'Africa/Maputo' }).format(
    new Date(iso),
  );
