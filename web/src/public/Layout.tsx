import type { Locale } from '@eg/shared';
import { Menu, Search, X } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { Consent, OPEN_CONSENT, track } from './Consent';
import { ContactList } from './Contact';
import { useSite } from './context';
import { Anchor } from './ui';

function Brand({ light = false }: { light?: boolean }) {
  const { site, locale } = useSite();
  return (
    <Link to={`/${locale}/`} className="flex min-w-0 items-center gap-2 sm:gap-3" aria-label={site.company.brandName}>
      {site.logo ? (
        <img src={site.logo.src} alt={site.company.brandName} width={site.logo.width} height={site.logo.height} className="h-11 w-auto" />
      ) : (
        <>
          <img src="/favicon.svg" alt="" width="40" height="40" />
          <span className="leading-none">
            <span className={`block font-serif text-xl font-bold ${light ? 'text-white' : 'text-navy-900'}`}>EG Agri</span>
            <span className={`block text-[0.65rem] font-semibold tracking-wide uppercase sm:text-xs sm:tracking-widest ${light ? 'text-gold-500' : 'text-earth-600'}`}>
              Import &amp; Export Lda
            </span>
          </span>
        </>
      )}
    </Link>
  );
}

export function Layout({
  children, alternates, loading,
}: {
  children: ReactNode;
  alternates: Partial<Record<Locale, string>>;
  loading: boolean;
}) {
  const { site, t, locale } = useSite();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const other: Locale = locale === 'en' ? 'pt' : 'en';
  const otherHref = alternates[other] ?? `/${other}/`;
  const contactHref = site.paths.CONTACT ?? `/${locale}/`;

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const links = site.header.map((l) => (
    <li key={l.href}>
      <NavLink
        to={l.href}
        className={({ isActive }) =>
          `block border-b-2 py-2 font-semibold whitespace-nowrap ${isActive ? 'border-gold-500 text-green-800' : 'border-transparent hover:border-sand-200'}`
        }
      >
        {l.label}
      </NavLink>
    </li>
  ));

  return (
    <div
      onClick={(e) => {
        const href = (e.target as HTMLElement).closest('a')?.getAttribute('href') ?? '';
        const method = href.startsWith('tel:') ? 'phone' : href.startsWith('mailto:') ? 'email' : href.startsWith('https://wa.me/') ? 'whatsapp' : '';
        if (method) track('contact_click', { method });
      }}
    >
      <a href="#main" className="sr-only z-50 bg-white p-3 focus:not-sr-only focus:absolute">
        {t('nav.skip')}
      </a>
      {loading && <div className="fixed inset-x-0 top-0 z-50 h-1 animate-pulse bg-gold-500" role="status" aria-label={t('common.loading')} />}
      <header className="sticky top-0 z-40 border-b border-sand-200 bg-white">
        <div className="wrap flex items-center justify-between gap-2 py-3 sm:gap-4">
          <Brand />
          <nav aria-label={t('nav.primary')} className="hidden xl:block">
            <ul className="flex gap-5 text-base">{links}</ul>
          </nav>
          <div className="flex shrink-0 items-center sm:gap-2">
            {site.paths.SEARCH && (
              <Link to={site.paths.SEARCH} className="grid size-11 place-items-center" aria-label={t('nav.search')}>
                <Search size={20} aria-hidden />
              </Link>
            )}
            <Link to={otherHref} hrefLang={other} lang={other} className="grid min-h-11 min-w-11 place-items-center px-1 text-sm font-semibold underline-offset-4 hover:underline sm:px-2" title={t('nav.languageLabel')} aria-label={t('nav.language')}>
              <span className="sm:hidden">{other.toUpperCase()}</span>
              <span className="hidden sm:inline">{t('nav.language')}</span>
            </Link>
            <Link to={contactHref} className="btn btn-primary btn-sm hidden md:inline-flex">
              {t('nav.enquire')}
            </Link>
            <button className="grid size-11 cursor-pointer place-items-center xl:hidden" aria-expanded={open} aria-controls="mobile-nav" aria-label={open ? t('nav.close') : t('nav.menu')} onClick={() => setOpen(!open)}>
              {open ? <X aria-hidden /> : <Menu aria-hidden />}
            </button>
          </div>
        </div>
        {open && (
          <nav id="mobile-nav" aria-label={t('nav.primary')} className="border-t border-sand-200 xl:hidden">
            <ul className="wrap max-h-[70vh] overflow-y-auto py-2 text-lg">{links}</ul>
          </nav>
        )}
      </header>

      <main id="main" tabIndex={-1}>
        {children}
      </main>

      <footer className="bg-navy-950 text-slate-200">
        <div className="wrap grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <Brand light />
            <p className="mt-4 text-sm">{locale === 'pt' ? site.site.footerTextPt : site.site.footerTextEn}</p>
          </div>
          <div>
            <h2 className="mb-3 text-base text-white">{t('footer.divisions')}</h2>
            <ul className="space-y-1.5 text-sm">
              {site.divisions.map((d) => (
                <li key={d.href}>
                  <Link className="hover:underline" to={d.href}>{d.title}</Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="mb-3 text-base text-white">{t('footer.company')}</h2>
            <ul className="space-y-1.5 text-sm">
              {site.footer.map((l) => (
                <li key={l.href}>
                  <Anchor className="hover:underline" href={l.href}>{l.label}</Anchor>
                </li>
              ))}
              {(site.site.ga4Id || site.site.gtmId) && (
                <li>
                  <button className="cursor-pointer hover:underline" onClick={() => window.dispatchEvent(new Event(OPEN_CONSENT))}>
                    {t('footer.cookieSettings')}
                  </button>
                </li>
              )}
            </ul>
          </div>
          <div>
            <h2 className="mb-3 text-base text-white">{t('footer.contact')}</h2>
            <ContactList compact />
          </div>
        </div>
        <div className="border-t border-white/15">
          <p className="wrap py-4 text-sm">
            © {new Date().getFullYear()} {site.company.legalName}. {t('footer.rights')}
          </p>
        </div>
      </footer>
      <Consent />
    </div>
  );
}
