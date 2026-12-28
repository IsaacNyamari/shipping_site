import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useSite } from './context';

declare global {
  interface Window {
    dataLayer?: unknown[];
  }
}

const KEY = 'consent.analytics';
export const OPEN_CONSENT = 'open-consent';

function gtag(..._args: unknown[]) {
  /* gtag.js requires the arguments object itself, not an array. */
  // eslint-disable-next-line prefer-rest-params
  window.dataLayer?.push(arguments);
}

export function track(event: string, params: Record<string, string> = {}) {
  if (!window.dataLayer) return;
  gtag('event', event, params);
  window.dataLayer.push({ event, ...params });
}

let loaded = false;
function loadAnalytics(ga4Id: string, gtmId: string) {
  if (loaded) return;
  loaded = true;
  window.dataLayer = window.dataLayer ?? [];
  const script = (src: string) => {
    const el = document.createElement('script');
    el.async = true;
    el.src = src;
    document.head.append(el);
  };
  if (gtmId) {
    window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    script(`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtmId)}`);
  }
  if (ga4Id) {
    script(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4Id)}`);
    gtag('js', new Date());
    gtag('config', ga4Id);
  }
}

export function Consent() {
  const { site, t } = useSite();
  const { ga4Id, gtmId, cookieBanner } = site.site;
  const hasAnalytics = Boolean(ga4Id || gtmId);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!hasAnalytics) return;
    const choice = localStorage.getItem(KEY);
    /* With the banner switched off, consent is assumed: only do so where the law allows. */
    if (choice === 'yes' || (!cookieBanner && choice !== 'no')) loadAnalytics(ga4Id, gtmId);
    else if (!choice) setOpen(true);
  }, [hasAnalytics, ga4Id, gtmId, cookieBanner]);

  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener(OPEN_CONSENT, show);
    return () => window.removeEventListener(OPEN_CONSENT, show);
  }, []);

  if (!open) return null;
  const choose = (accept: boolean) => {
    const wasLoaded = loaded;
    localStorage.setItem(KEY, accept ? 'yes' : 'no');
    setOpen(false);
    if (accept && hasAnalytics) loadAnalytics(ga4Id, gtmId);
    else if (wasLoaded) window.location.reload();
  };

  return (
    <section aria-label={t('cookie.title')} className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-2xl border border-sand-200 bg-white p-4 shadow-xl">
      <h2 className="text-lg">{t('cookie.title')}</h2>
      <p className="my-2 text-sm">
        {t('cookie.text')}{' '}
        <Link to={site.cookieHref} className="link">
          {t('cookie.policy')}
        </Link>
      </p>
      <div className="flex flex-wrap gap-2">
        <button className="btn btn-primary btn-sm" onClick={() => choose(true)}>
          {t('cookie.accept')}
        </button>
        <button className="btn btn-outline btn-sm" onClick={() => choose(false)}>
          {t('cookie.reject')}
        </button>
      </div>
    </section>
  );
}
