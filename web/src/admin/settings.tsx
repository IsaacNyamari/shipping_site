import { companySettingsSchema, contactSettingsSchema, menuSchema, notificationSchema, siteSettingsSchema } from '@eg/shared';
import { useState } from 'react';
import type { FieldValues } from 'react-hook-form';
import type { z } from 'zod';
import { api } from '../lib/api';
import { SchemaForm, type Field } from './form';
import { thumb, UploadForm, type MediaItem } from './MediaPicker';
import { Empty, Heading, Load, useAction, useGet } from './ui';

const t = (name: string, label: string, hint?: string): Field => ({ type: 'text', name, label, hint });
const area = (name: string, label: string): Field => ({ type: 'textarea', name, label });
const check = (name: string, label: string, hint?: string): Field => ({ type: 'checkbox', name, label, hint, wide: true });

const groups: { key: string; title: string; schema: z.ZodType<unknown, FieldValues>; fields: Field[] }[] = [
  { key: 'company', title: 'Company', schema: companySettingsSchema, fields: [
    t('legalName', 'Registered name'), t('brandName', 'Public brand name'),
    area('descriptionEn', 'Description (English)'), area('descriptionPt', 'Description (Portuguese)'),
    { type: 'media', name: 'logoId', label: 'Logo' },
    t('streetAddress', 'Street address'), t('city', 'City'), t('region', 'Province'), t('countryCode', 'Country code'),
    check('addressVerified', 'Address verified against the licence documents', 'If the documents show a different address, resolve this before ticking. The map appears only when ticked.'),
    t('mapQuery', 'Map search text or coordinates', 'Enter only the confirmed location.'),
    t('nuit', 'NUIT'), t('licenceNumber', 'Licence number'), t('licenceDate', 'Licence date (YYYY-MM-DD)'),
    area('licensedCategoriesEn', 'Licensed categories, one per line (English)'), area('licensedCategoriesPt', 'Licensed categories, one per line (Portuguese)'),
    check('showLicence', 'Show registration and licence details on the About page'),
  ] },
  { key: 'contact', title: 'Contact details', schema: contactSettingsSchema, fields: [
    t('email', 'Public email'), t('phone', 'Telephone', 'International format, for example +258 …'), t('whatsapp', 'WhatsApp number'),
    t('hoursEn', 'Business hours (English)'), t('hoursPt', 'Business hours (Portuguese)'),
    t('linkedin', 'LinkedIn URL'), t('facebook', 'Facebook URL'), t('instagram', 'Instagram URL'), t('x', 'X URL'), t('youtube', 'YouTube URL'),
    t('googleBusinessUrl', 'Verified Google Business Profile URL'),
  ] },
  { key: 'site', title: 'Website, SEO and analytics', schema: siteSettingsSchema, fields: [
    { type: 'select', name: 'defaultLocale', label: 'Default language for the root address', options: [['en', 'English'], ['pt', 'Portuguese']] },
    t('titleSuffix', 'Title suffix'),
    area('defaultDescriptionEn', 'Default meta description (English)'), area('defaultDescriptionPt', 'Default meta description (Portuguese)'),
    { type: 'media', name: 'defaultOgImageId', label: 'Default social image' },
    area('footerTextEn', 'Footer text (English)'), area('footerTextPt', 'Footer text (Portuguese)'),
    t('googleVerification', 'Google Search Console verification code', 'Only the content value of the meta tag.'),
    t('bingVerification', 'Bing verification code'),
    t('ga4Id', 'Google Analytics 4 measurement ID', 'G-XXXXXXX. Use either this or Tag Manager for GA4, not both.'),
    t('gtmId', 'Google Tag Manager container ID', 'GTM-XXXXXX'),
    t('searchConsoleProperty', 'Search Console property', 'For example sc-domain:example.com'),
    check('cookieBanner', 'Ask for consent before loading analytics', 'Leave on unless legal advice says consent is not required.'),
  ] },
];

function SettingsForm({ group }: { group: (typeof groups)[number] }) {
  const query = useGet<FieldValues>(`/admin/settings/${group.key}`);
  const save = useAction((v: FieldValues) => api(`/admin/settings/${group.key}`, { method: 'PUT', body: v }), 'Settings saved');
  return <Load query={query}>{(data) => <SchemaForm key={group.key} schema={group.schema} fields={group.fields} values={data} onSubmit={(v) => save.mutateAsync(v)} />}</Load>;
}

function Notifications() {
  const query = useGet<FieldValues>('/admin/notifications');
  const save = useAction((v: FieldValues) => api('/admin/notifications', { method: 'PUT', body: v }), 'Email settings saved');
  const test = useAction(() => api('/admin/notifications/test', { method: 'POST' }), 'Test email sent to your address');
  return (
    <Load query={query}>
      {(data) => (
        <SchemaForm
          schema={notificationSchema}
          values={data}
          onSubmit={(v) => save.mutateAsync(v)}
          fields={[
            t('smtpHost', 'SMTP server'), { type: 'number', name: 'smtpPort', label: 'Port' },
            check('smtpSecure', 'Use TLS from the start (port 465)', 'Otherwise STARTTLS is required.'),
            t('smtpUser', 'Username'), { type: 'password', name: 'smtpPass', label: data.hasPassword ? 'Password (leave empty to keep)' : 'Password' },
            t('fromAddress', 'From address'), { type: 'csv', name: 'recipients', label: 'Notify these addresses (comma separated)', wide: true },
            check('notifyOnEnquiry', 'Email a notification for each new enquiry'),
          ]}
        >
          <button type="button" className="btn btn-outline" onClick={() => test.mutate()}>Send test email</button>
        </SchemaForm>
      )}
    </Load>
  );
}

export function Settings({ can }: { can: (p: string) => boolean }) {
  const tabs = [...groups.map((g) => [g.key, g.title] as const), ...(can('settings.manage') ? [['email', 'Email notifications'] as const] : [])];
  const [tab, setTab] = useState<string>('company');
  return (
    <>
      <Heading title="Website settings" />
      <div className="mb-4 flex flex-wrap gap-2" role="tablist">
        {tabs.map(([k, label]) => <button key={k} role="tab" aria-selected={tab === k} className={`btn btn-sm ${tab === k ? 'btn-primary' : 'btn-outline'}`} onClick={() => setTab(k)}>{label}</button>)}
      </div>
      <div className="panel">{tab === 'email' ? <Notifications /> : <SettingsForm key={tab} group={groups.find((g) => g.key === tab)!} />}</div>
    </>
  );
}

interface Menu { key: string; name: string; items: FieldValues[] }

export function Menus() {
  const menus = useGet<Menu[]>('/admin/menus');
  const pages = useGet<{ id: string; translations: { locale: string; title: string }[] }[]>('/admin/pages');
  const save = useAction(({ key, value }: { key: string; value: FieldValues }) => api(`/admin/menus/${key}`, { method: 'PUT', body: value }), 'Menu saved');
  if (!pages.data) return <Load query={pages}>{() => null}</Load>;
  const options: [string, string][] = [['', 'Custom link'], ...pages.data.map((p): [string, string] => [p.id, p.translations.find((x) => x.locale === 'en')?.title ?? p.id])];
  return (
    <>
      <Heading title="Navigation menus" />
      <Load query={menus}>
        {(list) => (
          <div className="space-y-6">
            {list.map((menu) => (
              <section key={menu.key} className="panel">
                <h2 className="mb-4 text-xl md:text-xl">{menu.name}</h2>
                <SchemaForm
                  schema={menuSchema}
                  values={{ items: menu.items.map((i) => ({ ...i, pageId: i.pageId ?? '' })) }}
                  onSubmit={(value) => save.mutateAsync({ key: menu.key, value })}
                  fields={[{ type: 'list', name: 'items', label: 'Links', itemLabel: 'Link', empty: { pageId: '', url: '', labelEn: '', labelPt: '', isVisible: true }, fields: [
                    { type: 'select', name: 'pageId', label: 'Page', options }, t('url', 'Custom address (when not a page)'),
                    t('labelEn', 'Label override (English)'), t('labelPt', 'Label override (Portuguese)'), check('isVisible', 'Visible'),
                  ] }]}
                />
              </section>
            ))}
          </div>
        )}
      </Load>
    </>
  );
}

const MEDIA_FIELDS = {
  altEn: 'Alt (English)', altPt: 'Alt (Portuguese)', captionEn: 'Caption (English)', captionPt: 'Caption (Portuguese)',
  category: 'Category', credit: 'Credit', license: 'Licence', sourceUrl: 'Source URL',
} as const;

export function MediaLibrary({ can }: { can: (p: string) => boolean }) {
  const query = useGet<MediaItem[]>('/admin/media');
  const update = useAction(({ id, body }: { id: string; body: unknown }) => api(`/admin/media/${id}`, { method: 'PUT', body }), 'Image details saved');
  const replace = useAction(({ id, body }: { id: string; body: FormData }) => api(`/admin/media/${id}/file`, { method: 'POST', body }), 'Image replaced');
  const remove = useAction((id: string) => api(`/admin/media/${id}`, { method: 'DELETE' }), 'Image deleted');
  const [category, setCategory] = useState('');
  return (
    <>
      <Heading title="Media library" />
      {can('media.manage') && <UploadForm />}
      <div className="mt-6">
        <Load query={query}>
          {(items) => {
            const categories = [...new Set(items.map((m) => m.category).filter(Boolean))].sort();
            const shown = items.filter((m) => !category || m.category === category);
            return items.length === 0 ? <Empty>No images yet.</Empty> : (
              <>
                <label className="mb-4 block max-w-xs"><span className="label">Show category</span>
                  <select className="field" value={category} onChange={(e) => setCategory(e.target.value)}>
                    <option value="">All ({items.length})</option>
                    {categories.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </label>
                <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {shown.map((m) => (
                    <li key={m.id} className="panel">
                      <a href={`/uploads/${m.baseName}-${m.widths.at(-1)}.webp`} target="_blank" rel="noreferrer" title="Open full size">
                        <img src={thumb(m)} alt={m.altEn} loading="lazy" className="h-40 w-full object-cover" />
                      </a>
                      <p className="mt-2 truncate text-xs">{m.originalName} · {m.width}×{m.height}</p>
                      <details className="mt-2">
                        <summary className="cursor-pointer text-sm font-semibold">Details</summary>
                        <form key={m.baseName} className="mt-2 space-y-2" onSubmit={(e) => { e.preventDefault(); update.mutate({ id: m.id, body: Object.fromEntries(new FormData(e.currentTarget)) }); }}>
                          {(Object.keys(MEDIA_FIELDS) as (keyof typeof MEDIA_FIELDS)[]).map((k) => (
                            <label key={k} className="block"><span className="label">{MEDIA_FIELDS[k]}</span><input className="field" name={k} defaultValue={m[k]} /></label>
                          ))}
                          {can('media.manage') && (
                            <div className="flex flex-wrap gap-2">
                              <button className="btn btn-primary btn-sm">Save</button>
                              <label className="btn btn-outline btn-sm cursor-pointer">
                                Replace file
                                <input
                                  type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only"
                                  onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (!file) return;
                                    const body = new FormData();
                                    body.append('file', file);
                                    replace.mutate({ id: m.id, body });
                                  }}
                                />
                              </label>
                              <button type="button" className="btn btn-danger btn-sm" onClick={() => window.confirm('Delete this image? Pages using it will show no image.') && remove.mutate(m.id)}>Delete</button>
                            </div>
                          )}
                        </form>
                      </details>
                    </li>
                  ))}
                </ul>
              </>
            );
          }}
        </Load>
      </div>
    </>
  );
}

interface Translation { key: string; defaultEn: string; defaultPt: string; en: string; pt: string }

export function Translations() {
  const query = useGet<Translation[]>('/admin/translations');
  const [filter, setFilter] = useState('');
  const [edits, setEdits] = useState<Record<string, string>>({});
  const save = useAction(
    () => api('/admin/translations', { method: 'PUT', body: Object.entries(edits).map(([id, value]) => { const [locale, key] = id.split('|'); return { locale, key, value }; }) }),
    'Translations saved',
    () => setEdits({}),
  );
  return (
    <>
      <Heading title="Interface translations">
        <button className="btn btn-primary btn-sm" disabled={!Object.keys(edits).length || save.isPending} onClick={() => save.mutate()}>Save changes</button>
      </Heading>
      <p className="mb-3 text-sm">Buttons, labels and messages. Leave a box empty to use the default shown in grey. Page text is edited under Pages.</p>
      <input className="field mb-3 max-w-sm" type="search" aria-label="Filter translations" placeholder="Filter" value={filter} onChange={(e) => setFilter(e.target.value)} />
      <Load query={query}>
        {(rows) => (
          <div className="panel space-y-3">
            {rows.filter((r) => `${r.key} ${r.defaultEn} ${r.defaultPt}`.toLowerCase().includes(filter.toLowerCase())).map((r) => (
              <div key={r.key} className="grid gap-2 border-b border-slate-100 pb-3 md:grid-cols-[14rem_1fr_1fr]">
                <code className="text-xs">{r.key}</code>
                {(['en', 'pt'] as const).map((l) => (
                  <textarea key={l} rows={2} className="field text-sm" aria-label={`${r.key} (${l})`} placeholder={l === 'en' ? r.defaultEn : r.defaultPt} value={edits[`${l}|${r.key}`] ?? r[l]} onChange={(e) => setEdits({ ...edits, [`${l}|${r.key}`]: e.target.value })} />
                ))}
              </div>
            ))}
          </div>
        )}
      </Load>
    </>
  );
}
