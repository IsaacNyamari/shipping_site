import { Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useSite } from './context';

export function ContactList({ compact = false }: { compact?: boolean }) {
  const { site, t, locale } = useSite();
  const { company, contact } = site;
  const hours = locale === 'pt' ? contact.hoursPt : contact.hoursEn;
  const address = [company.streetAddress, company.city, locale === 'pt' ? 'Moçambique' : 'Mozambique'].filter(Boolean).join(', ');
  const social = (
    [['LinkedIn', contact.linkedin], ['Facebook', contact.facebook], ['Instagram', contact.instagram], ['X', contact.x], ['YouTube', contact.youtube], ['Google', contact.googleBusinessUrl]] as const
  ).filter(([, url]) => url);

  const row = (icon: ReactNode, label: string, value: ReactNode) => (
    <div className="flex gap-3">
      <span className="mt-1 shrink-0 text-gold-500" aria-hidden>{icon}</span>
      <div>
        <dt className={compact ? 'sr-only' : 'font-semibold'}>{label}</dt>
        <dd className="break-words">{value}</dd>
      </div>
    </div>
  );

  return (
    <div className={compact ? 'text-sm' : ''}>
      <dl className="space-y-3">
        {row(<MapPin size={18} />, t('contact.address'), <address className="not-italic">{address}</address>)}
        {contact.phone && row(<Phone size={18} />, t('contact.phone'), <a className="hover:underline" href={`tel:${contact.phone.replace(/[^+\d]/g, '')}`}>{contact.phone}</a>)}
        {contact.whatsapp && row(<MessageCircle size={18} />, t('contact.whatsapp'), <a className="hover:underline" href={`https://wa.me/${contact.whatsapp.replace(/\D/g, '')}`} rel="noopener noreferrer" target="_blank">{contact.whatsapp}</a>)}
        {contact.email && row(<Mail size={18} />, t('contact.email'), <a className="hover:underline" href={`mailto:${contact.email}`}>{contact.email}</a>)}
        {hours && row(<Clock size={18} />, t('contact.hours'), hours)}
      </dl>
      {!compact && !contact.phone && !contact.email && <p className="mt-4 text-sm">{t('contact.pending')}</p>}
      {social.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-4" aria-label={t('contact.social')}>
          {social.map(([name, url]) => (
            <li key={name}>
              <a href={url} className="underline underline-offset-4" target="_blank" rel="noopener noreferrer">{name}</a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** The map appears only for a verified address, and contacts Google only on request. */
export function LocationMap() {
  const { site, t } = useSite();
  const [load, setLoad] = useState(false);
  const { addressVerified, mapQuery } = site.company;
  if (!addressVerified || !mapQuery) return null;
  return (
    <section className="wrap pb-16" aria-label={t('contact.map')}>
      {load ? (
        <iframe title={t('contact.map')} className="h-96 w-full border-0" loading="lazy" referrerPolicy="no-referrer-when-downgrade" src={`https://www.google.com/maps?q=${encodeURIComponent(mapQuery)}&output=embed`} />
      ) : (
        <div className="bg-sand-100 p-10 text-center">
          <button className="btn btn-primary" onClick={() => setLoad(true)}>{t('contact.loadMap')}</button>
          <p className="mt-3 text-sm">{t('contact.mapNotice')}</p>
        </div>
      )}
    </section>
  );
}
