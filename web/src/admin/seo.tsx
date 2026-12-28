import { redirectSchema, seoSchema } from '@eg/shared';
import { useState } from 'react';
import { api } from '../lib/api';
import { SchemaForm, type Field } from './form';
import { Badge, dateTime, Empty, Heading, Load, Table, useAction, useGet } from './ui';

interface SeoRow {
  type: string; id: string; locale: string; name: string; url: string; published: boolean;
  title: string; description: string; issues: string[]; seo: Record<string, unknown> | null;
}

const fields: Field[] = [
  { type: 'text', name: 'title', label: 'SEO title', hint: 'Aim for 60 characters or fewer.', wide: true },
  { type: 'textarea', name: 'description', label: 'Meta description', hint: 'Aim for 160 characters or fewer.' },
  { type: 'text', name: 'focusKeyword', label: 'Focus keyword' },
  { type: 'text', name: 'secondaryKeywords', label: 'Secondary keywords' },
  { type: 'text', name: 'canonicalUrl', label: 'Canonical URL override', hint: 'Leave empty to use this page’s own address.', wide: true },
  { type: 'text', name: 'ogTitle', label: 'Social title' },
  { type: 'media', name: 'ogImageId', label: 'Social sharing image' },
  { type: 'textarea', name: 'ogDescription', label: 'Social description' },
  { type: 'checkbox', name: 'noindex', label: 'noindex: keep out of search results' },
  { type: 'checkbox', name: 'nofollow', label: 'nofollow: do not follow links on this page' },
  { type: 'checkbox', name: 'includeInSitemap', label: 'Include in XML sitemap' },
  { type: 'checkbox', name: 'structuredData', label: 'Add page structured data (JSON-LD)' },
];
const empty = { title: '', description: '', focusKeyword: '', secondaryKeywords: '', canonicalUrl: '', ogTitle: '', ogDescription: '', ogImageId: '', noindex: false, nofollow: false, includeInSitemap: true, structuredData: true };

const Snippet = ({ url, title, description }: { url: string; title: string; description: string }) => (
  <div className="rounded-sm border border-slate-200 p-4" aria-label="Search result preview">
    <p className="truncate text-sm text-slate-700">{url}</p>
    <p className="truncate text-xl text-[#1a0dab]">{title.length > 60 ? `${title.slice(0, 59)}…` : title}</p>
    <p className="text-sm text-slate-700">{description.length > 160 ? `${description.slice(0, 159)}…` : description}</p>
    <p className="mt-2 text-xs text-slate-500">An approximation. Google may show different text.</p>
  </div>
);

export function SeoPages() {
  const query = useGet<{ siteUrl: string; rows: SeoRow[] }>('/admin/seo');
  const [open, setOpen] = useState<SeoRow | null>(null);
  const [filter, setFilter] = useState('');
  const save = useAction(
    (v: unknown) => api(`/admin/seo/${open!.type}/${open!.id}/${open!.locale}`, { method: 'PUT', body: { ...(v as object), ogImageId: (v as { ogImageId: string }).ogImageId || null } }),
    'SEO settings saved',
    () => setOpen(null),
  );
  return (
    <>
      <Heading title="SEO: page metadata" />
      <Load query={query}>
        {({ siteUrl, rows }) =>
          open ? (
            <div className="panel space-y-5">
              <div className="flex justify-between gap-3">
                <h2 className="text-xl md:text-xl">{open.name} ({open.locale}) — {open.url}</h2>
                <button className="btn btn-outline btn-sm" onClick={() => setOpen(null)}>Back</button>
              </div>
              <Snippet url={`${siteUrl}${open.url}`} title={open.title} description={open.description} />
              <ul className="list-disc pl-5 text-sm">{open.issues.map((i) => <li key={i}>{i}</li>)}</ul>
              <p className="text-sm text-slate-600">Hreflang links are generated automatically between the language versions of the same record.</p>
              <SchemaForm
                key={`${open.id}${open.locale}`}
                schema={seoSchema}
                fields={fields}
                values={{ ...empty, ...open.seo, ogImageId: (open.seo?.ogImageId as string) ?? '' }}
                onSubmit={(v) => save.mutateAsync(v)}
              />
            </div>
          ) : (
            <>
              <label className="mb-3 block max-w-sm"><span className="label">Filter</span><input className="field" type="search" value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Name or address" /></label>
              <Table head={['Page', 'Language', 'Address', 'Checks', '']} rows={rows.filter((r) => `${r.name} ${r.url}`.toLowerCase().includes(filter.toLowerCase())).map((r) => ({
                key: `${r.type}${r.id}${r.locale}`,
                cells: [r.name, r.locale, r.url, r.issues.length ? <ul key="i" className="list-disc pl-4">{r.issues.map((i) => <li key={i}>{i}</li>)}</ul> : <Badge key="ok" value="complete: yes" />, <button key="e" className="link cursor-pointer" onClick={() => setOpen(r)}>Edit</button>],
              }))} />
            </>
          )
        }
      </Load>
    </>
  );
}

interface Status {
  indexable: boolean; sitemapUrl: string; sitemapCounts: Record<string, number>; robots: string; redirects: number;
  pagesChecked: number; pagesWithCustomMetadata: number; brokenLinks: { page: string; issue: string }[];
  integrations: Record<string, boolean>;
}
type Report = { configured: false } | {
  configured: true; range: { startDate: string; endDate: string };
  totals: { clicks: number; impressions: number; ctr: number; position: number } | null;
  queries: { keys: string[]; clicks: number; impressions: number; ctr: number; position: number }[];
  sitemaps: { path: string; lastDownloaded?: string; errors?: string; warnings?: string }[];
};

export function SeoMonitoring() {
  const status = useGet<Status>('/admin/seo/status');
  const search = useGet<Report>('/admin/seo/search-console');
  const pct = (v: number) => `${(v * 100).toFixed(1)}%`;
  return (
    <>
      <Heading title="SEO monitoring" />
      <Load query={status}>
        {(s) => (
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="panel space-y-2">
              <h2 className="text-xl md:text-xl">Indexing and sitemap</h2>
              <p>Search engine indexing: <Badge value={s.indexable ? 'allowed: yes' : 'blocked (not production)'} /></p>
              <p><a className="link" href={s.sitemapUrl} target="_blank" rel="noreferrer">Sitemap index</a></p>
              <ul className="text-sm">{Object.entries(s.sitemapCounts).map(([k, v]) => <li key={k}>{k}: {v} URLs</li>)}</ul>
              <p>Custom metadata: {s.pagesWithCustomMetadata} of {s.pagesChecked} language versions</p>
              <p>Redirects: {s.redirects}</p>
            </section>
            <section className="panel space-y-2">
              <h2 className="text-xl md:text-xl">Integrations</h2>
              <ul>{Object.entries(s.integrations).map(([k, v]) => <li key={k} className="flex justify-between border-b border-slate-100 py-1"><span>{k}</span><Badge value={v ? 'configured' : 'not configured'} /></li>)}</ul>
              <p className="text-sm text-slate-600">“Configured” means a value has been entered. It does not confirm that the service has verified the site.</p>
            </section>
            <section className="panel"><h2 className="mb-2 text-xl md:text-xl">robots.txt</h2><pre className="overflow-x-auto bg-slate-50 p-3 text-sm">{s.robots}</pre></section>
            <section className="panel">
              <h2 className="mb-2 text-xl md:text-xl">Broken internal links</h2>
              {s.brokenLinks.length ? <ul className="text-sm">{s.brokenLinks.map((b) => <li key={b.page + b.issue}>{b.page}: {b.issue}</li>)}</ul> : <p>None found in page sections, product descriptions and articles.</p>}
            </section>
          </div>
        )}
      </Load>
      <section className="mt-6">
        <h2 className="mb-3 text-xl md:text-xl">Google Search Console</h2>
        <Load query={search}>
          {(r) =>
            !r.configured ? (
              <Empty>Data source not configured. See docs/google-search-console.md.</Empty>
            ) : (
              <>
                <p className="mb-3">{r.range.startDate} to {r.range.endDate}: {r.totals ? `${r.totals.clicks} clicks, ${r.totals.impressions} impressions, CTR ${pct(r.totals.ctr)}, average position ${r.totals.position.toFixed(1)}` : 'no data reported'}</p>
                <Table head={['Query', 'Clicks', 'Impressions', 'CTR', 'Position']} rows={r.queries.map((q) => ({ key: q.keys[0]!, cells: [q.keys[0], q.clicks, q.impressions, pct(q.ctr), q.position.toFixed(1)] }))} />
                <h3 className="mt-4 mb-2">Submitted sitemaps</h3>
                <Table head={['Sitemap', 'Last read', 'Errors', 'Warnings']} rows={r.sitemaps.map((m) => ({ key: m.path, cells: [m.path, dateTime(m.lastDownloaded), m.errors ?? '0', m.warnings ?? '0'] }))} />
              </>
            )
          }
        </Load>
      </section>
    </>
  );
}

interface Redirect { id: string; fromPath: string; toPath: string; statusCode: number; hits: number }

export function Redirects() {
  const query = useGet<Redirect[]>('/admin/redirects');
  const [version, setVersion] = useState(0);
  const save = useAction((v: unknown) => api('/admin/redirects', { method: 'POST', body: v }), 'Redirect saved', () => setVersion((n) => n + 1));
  const remove = useAction((id: string) => api(`/admin/redirects/${id}`, { method: 'DELETE' }), 'Redirect removed');
  return (
    <>
      <Heading title="Redirects" />
      <div className="panel mb-6">
        <SchemaForm
          key={version}
          schema={redirectSchema}
          submitLabel="Add redirect"
          values={{ fromPath: '', toPath: '', statusCode: 301 }}
          fields={[{ type: 'text', name: 'fromPath', label: 'From path', hint: 'For example /en/old-page' }, { type: 'text', name: 'toPath', label: 'To path or https URL' }]}
          onSubmit={(v) => save.mutateAsync(v)}
        />
      </div>
      <Load query={query}>
        {(rows) => <Table head={['From', 'To', 'Code', 'Hits', '']} rows={rows.map((r) => ({ key: r.id, cells: [r.fromPath, r.toPath, r.statusCode, r.hits, <button key="d" className="link cursor-pointer" onClick={() => window.confirm('Remove this redirect?') && remove.mutate(r.id)}>Remove</button>] }))} />}
      </Load>
    </>
  );
}
