import {
  articleSchema, AVAILABILITY, blogCategorySchema, categorySchema, CONTENT_STATUSES, divisionSchema, PAGE_TYPES,
  pageSchema, productSchema, userSchema,
} from '@eg/shared';
import type { FieldValues } from 'react-hook-form';
import { Link, useNavigate, useParams } from 'react-router';
import type { z } from 'zod';
import { api } from '../lib/api';
import { SchemaForm, type Field, type Option } from './form';
import { Badge, dateTime, Heading, Load, Table, useAction, useGet } from './ui';

/* Server rows are loosely typed here; every write is validated by the shared schema on both sides. */
type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
type Lookups = Record<string, Option[]>;

interface Resource {
  title: string;
  singular: string;
  endpoint: string;
  schema: z.ZodType<unknown, FieldValues>;
  lookups?: Record<string, { path: string; map: (row: Row) => Option }>;
  fields: (lookups: Lookups, row: Row | undefined) => Field[];
  head: string[];
  cells: (row: Row) => React.ReactNode[];
  empty: (lookups: Lookups) => FieldValues;
  toForm: (row: Row) => FieldValues;
  previewUrl?: (row: Row) => string | null;
}

const byLocale = (translations: Row[]) => [...translations].sort((a, b) => a.locale.localeCompare(b.locale));
const name = (row: Row, key = 'name') => {
  const t = byLocale(row.translations ?? []);
  return (t[0]?.[key] as string) ?? row.id;
};
const localInput = (iso: string | null) => {
  if (!iso) return '';
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};
const statusOptions: Option[] = CONTENT_STATUSES.map((s) => [s, s.charAt(0) + s.slice(1).toLowerCase()]);
const publishing: Field[] = [
  { type: 'select', name: 'status', label: 'Status', options: statusOptions },
  { type: 'datetime', name: 'publishAt', label: 'Publication date', hint: 'Used when the status is Scheduled.' },
];
const bothLocales = (empty: FieldValues) => [{ ...empty, locale: 'en' }, { ...empty, locale: 'pt' }];

const blockFields: Field[] = [
  { type: 'select', name: 'type', label: 'Section type', options: [['hero', 'Hero (top banner)'], ['prose', 'Text'], ['split', 'Feature with image'], ['list', 'List'], ['cards', 'Columns'], ['divisions', 'Business divisions index'], ['cta', 'Call to action'], ['enquiry', 'Enquiry form'], ['gallery', 'Image gallery'], ['banner', 'Photograph banner']] },
  { type: 'checkbox', name: 'visible', label: 'Show this section' },
  { type: 'text', name: 'heading', label: 'Heading', wide: true },
  { type: 'textarea', name: 'body', label: 'Text', hint: 'Blank line between paragraphs. "- " for bullets, **bold**, [link text](/en/contact).' },
  { type: 'text', name: 'label', label: 'Button or link label' },
  { type: 'text', name: 'href', label: 'Button or link address' },
  { type: 'text', name: 'label2', label: 'Second button label (hero)' },
  { type: 'text', name: 'href2', label: 'Second button address (hero)' },
  { type: 'media', name: 'imageId', label: 'Section image', hint: 'Feature, call to action and photograph banner sections.' },
  { type: 'mediaList', name: 'imageIds', label: 'Gallery images' },
  { type: 'list', name: 'items', label: 'Items (lists and columns)', itemLabel: 'Item', empty: { title: '', text: '', href: '' }, fields: [{ type: 'text', name: 'title', label: 'Title' }, { type: 'text', name: 'href', label: 'Link (optional)' }, { type: 'textarea', name: 'text', label: 'Text' }] },
];
const emptyBlock = { type: 'prose', heading: '', body: '', label: '', href: '', label2: '', href2: '', imageId: '', imageIds: [], visible: true, items: [] };

const pageTranslation = { path: '', title: '', navLabel: '', intro: '', blocks: [] };
const productTranslation = { name: '', slug: '', description: '', specifications: [], origin: '', packaging: '', minimumOrder: '' };
const articleTranslation = { slug: '', title: '', excerpt: '', body: '' };

export const resources: Record<string, Resource> = {
  pages: {
    title: 'Pages', singular: 'page', endpoint: '/admin/pages', schema: pageSchema,
    head: ['Title', 'Type', 'Status', 'Updated'],
    cells: (r) => [name(r, 'title'), r.type, <Badge key="s" value={r.status} />, dateTime(r.updatedAt)],
    fields: (_l, row) => [
      { type: 'text', name: 'key', label: 'Internal key', hint: 'Lowercase words joined by hyphens. Not shown to visitors.' },
      { type: 'select', name: 'type', label: 'Page type', options: (row ? [row.type as string] : PAGE_TYPES.filter((t) => ['CUSTOM', 'DIVISION', 'LEGAL'].includes(t))).map((t) => [t, t]) },
      ...publishing,
      { type: 'media', name: 'imageId', label: 'Main image' },
      { type: 'locales', name: 'translations', label: 'Content', empty: pageTranslation, fields: [
        { type: 'text', name: 'title', label: 'Page heading (H1)' },
        { type: 'text', name: 'navLabel', label: 'Menu label' },
        { type: 'text', name: 'path', label: 'URL path after the language', hint: 'For example services/seafood. Changing a published path creates a redirect.', wide: true },
        { type: 'textarea', name: 'intro', label: 'Introduction' },
        { type: 'list', name: 'blocks', label: 'Page sections', itemLabel: 'Section', empty: emptyBlock, fields: blockFields },
      ] },
    ],
    empty: () => ({ key: '', type: 'CUSTOM', status: 'DRAFT', publishAt: '', imageId: '', translations: bothLocales(pageTranslation) }),
    toForm: (r) => ({ ...r, publishAt: localInput(r.publishAt), imageId: r.imageId ?? '', translations: byLocale(r.translations) }),
    previewUrl: (r) => {
      const t = byLocale(r.translations)[0];
      return t ? (t.path ? `/en/${t.path}` : '/en/') : null;
    },
  },
  divisions: {
    title: 'Business divisions and services', singular: 'division', endpoint: '/admin/divisions', schema: divisionSchema,
    lookups: { pages: { path: '/admin/pages', map: (p) => [p.id, p.type === 'DIVISION' ? name(p, 'title') : ''] } },
    head: ['Division', 'Order', 'Services', 'Visible'],
    cells: (r) => [name(r.page, 'title'), r.sortOrder, r.services.length, r.isVisible ? 'Yes' : 'No'],
    fields: (l) => [
      { type: 'select', name: 'pageId', label: 'Division page', hint: 'Create the page first, with page type DIVISION.', options: [['', 'Choose…'], ...l.pages!.filter(([, label]) => label)] },
      { type: 'number', name: 'sortOrder', label: 'Order' },
      { type: 'checkbox', name: 'isVisible', label: 'Show in navigation and footer' },
      { type: 'list', name: 'services', label: 'Services', itemLabel: 'Service', empty: { isVisible: true, translations: bothLocales({ name: '', description: '' }) }, fields: [
        { type: 'checkbox', name: 'isVisible', label: 'Visible' },
        { type: 'locales', name: 'translations', label: 'Text', empty: { name: '', description: '' }, fields: [{ type: 'text', name: 'name', label: 'Name', wide: true }, { type: 'textarea', name: 'description', label: 'Description' }] },
      ] },
    ],
    empty: () => ({ pageId: '', sortOrder: 0, isVisible: true, services: [] }),
    toForm: (r) => ({ ...r, services: r.services.map((s: Row) => ({ ...s, translations: byLocale(s.translations) })) }),
  },
  products: {
    title: 'Products', singular: 'product', endpoint: '/admin/products', schema: productSchema,
    lookups: { categories: { path: '/admin/categories', map: (c) => [c.id, name(c)] } },
    head: ['Product', 'Category', 'Status', 'Availability'],
    cells: (r) => [name(r), name(r.category), <Badge key="s" value={r.status} />, <Badge key="a" value={r.availability} />],
    fields: (l) => [
      { type: 'select', name: 'categoryId', label: 'Category', options: l.categories! },
      { type: 'select', name: 'availability', label: 'Availability', hint: 'Only choose "Available" when it has been confirmed.', options: AVAILABILITY.map((a) => [a, a.replace('_', ' ')]) },
      ...publishing,
      { type: 'mediaList', name: 'imageIds', label: 'Product images' },
      { type: 'locales', name: 'translations', label: 'Content', empty: productTranslation, fields: [
        { type: 'text', name: 'name', label: 'Name' },
        { type: 'text', name: 'slug', label: 'URL slug' },
        { type: 'textarea', name: 'description', label: 'Description' },
        { type: 'text', name: 'origin', label: 'Origin' },
        { type: 'text', name: 'packaging', label: 'Packaging' },
        { type: 'text', name: 'minimumOrder', label: 'Minimum order quantity' },
        { type: 'list', name: 'specifications', label: 'Specifications', itemLabel: 'Specification', empty: { label: '', value: '' }, fields: [{ type: 'text', name: 'label', label: 'Property' }, { type: 'text', name: 'value', label: 'Value' }] },
      ] },
    ],
    empty: (l) => ({ categoryId: l.categories![0]?.[0] ?? '', status: 'DRAFT', publishAt: '', availability: 'ON_REQUEST', imageIds: [], translations: bothLocales(productTranslation) }),
    toForm: (r) => ({ ...r, publishAt: localInput(r.publishAt), translations: byLocale(r.translations) }),
    previewUrl: (r) => `/en/products/${byLocale(r.translations)[0]?.slug}`,
  },
  categories: {
    title: 'Product categories', singular: 'category', endpoint: '/admin/categories', schema: categorySchema,
    head: ['Category', 'Order', 'Products', 'Visible'],
    cells: (r) => [name(r), r.sortOrder, r._count.products, r.isVisible ? 'Yes' : 'No'],
    fields: () => [
      { type: 'number', name: 'sortOrder', label: 'Order' },
      { type: 'checkbox', name: 'isVisible', label: 'Visible' },
      { type: 'locales', name: 'translations', label: 'Content', empty: { name: '', slug: '', description: '' }, fields: [{ type: 'text', name: 'name', label: 'Name' }, { type: 'text', name: 'slug', label: 'Filter slug' }, { type: 'textarea', name: 'description', label: 'Description' }] },
    ],
    empty: () => ({ sortOrder: 0, isVisible: true, translations: bothLocales({ name: '', slug: '', description: '' }) }),
    toForm: (r) => ({ ...r, translations: byLocale(r.translations) }),
  },
  articles: {
    title: 'Blog and insights', singular: 'article', endpoint: '/admin/articles', schema: articleSchema,
    lookups: { categories: { path: '/admin/blog-categories', map: (c) => [c.id, c.nameEn] } },
    head: ['Title', 'Status', 'Author', 'Updated'],
    cells: (r) => [name(r, 'title'), <Badge key="s" value={r.status} />, r.authorName, dateTime(r.updatedAt)],
    fields: (l) => [
      ...publishing,
      { type: 'text', name: 'authorName', label: 'Author' },
      { type: 'media', name: 'featuredImageId', label: 'Featured image' },
      { type: 'checks', name: 'categoryIds', label: 'Categories', options: l.categories! },
      { type: 'csv', name: 'tagNames', label: 'Tags (comma separated)', wide: true },
      { type: 'checkbox', name: 'factChecked', label: 'I have checked this article for factual accuracy', hint: 'Required before publishing.', wide: true },
      { type: 'locales', name: 'translations', label: 'Content', empty: articleTranslation, fields: [
        { type: 'text', name: 'title', label: 'Title' },
        { type: 'text', name: 'slug', label: 'URL slug' },
        { type: 'textarea', name: 'excerpt', label: 'Summary' },
        { type: 'textarea', name: 'body', label: 'Article', hint: 'Use "## " for headings, "- " for bullets and [text](/en/services) for internal links.' },
      ] },
    ],
    empty: () => ({ status: 'DRAFT', publishAt: '', authorName: '', featuredImageId: '', factChecked: false, categoryIds: [], tagNames: [], optionalLocales: true, translations: [{ ...articleTranslation, locale: 'en' }] }),
    toForm: (r) => ({ ...r, optionalLocales: true, publishAt: localInput(r.publishAt), featuredImageId: r.featuredImageId ?? '', translations: byLocale(r.translations) }),
    previewUrl: (r) => {
      const t = byLocale(r.translations)[0];
      return t ? `/${t.locale}/${t.locale === 'en' ? 'insights' : 'artigos'}/${t.slug}` : null;
    },
  },
  'blog-categories': {
    title: 'Blog categories', singular: 'category', endpoint: '/admin/blog-categories', schema: blogCategorySchema,
    head: ['English', 'Portuguese', 'Slug'],
    cells: (r) => [r.nameEn, r.namePt, r.slug],
    fields: () => [{ type: 'text', name: 'nameEn', label: 'Name (English)' }, { type: 'text', name: 'namePt', label: 'Name (Portuguese)' }, { type: 'text', name: 'slug', label: 'Slug' }],
    empty: () => ({ nameEn: '', namePt: '', slug: '' }),
    toForm: (r) => r,
  },
  users: {
    title: 'Users', singular: 'user', endpoint: '/admin/users', schema: userSchema,
    lookups: { roles: { path: '/admin/roles', map: (r) => [r.id, r.name] } },
    head: ['Name', 'Email', 'Role', '2FA', 'Active', 'Last sign-in'],
    cells: (r) => [r.name, r.email, r.role.name, r.totpEnabled ? 'On' : 'Off', r.isActive ? 'Yes' : 'No', dateTime(r.lastLoginAt)],
    fields: (l, row) => [
      { type: 'text', name: 'name', label: 'Name' },
      { type: 'text', name: 'email', label: 'Email' },
      { type: 'select', name: 'roleId', label: 'Role', options: l.roles! },
      { type: 'password', name: 'password', label: row ? 'New password (leave empty to keep)' : 'Password', hint: 'At least 12 characters.' },
      { type: 'checkbox', name: 'isActive', label: 'Active' },
    ],
    empty: (l) => ({ name: '', email: '', roleId: l.roles!.at(-1)?.[0] ?? '', password: '', isActive: true }),
    toForm: (r) => ({ ...r, password: '' }),
  },
};

export function ResourceList({ id }: { id: string }) {
  const resource = resources[id]!;
  const query = useGet<Row[]>(resource.endpoint);
  return (
    <>
      <Heading title={resource.title}>
        <Link className="btn btn-primary btn-sm" to={`/admin/${id}/new`}>New {resource.singular}</Link>
      </Heading>
      <Load query={query}>
        {(rows) => (
          <Table
            head={[...resource.head, '']}
            rows={rows.map((r) => ({ key: r.id, cells: [...resource.cells(r), <Link key="e" className="link" to={`/admin/${id}/${r.id}`}>Edit</Link>] }))}
          />
        )}
      </Load>
    </>
  );
}

function useLookups(resource: Resource) {
  const entries = Object.entries(resource.lookups ?? {});
  /* A resource has at most one lookup, so this hook order is stable. */
  const first = entries[0];
  const query = useGet<Row[]>(first?.[1].path ?? '', Boolean(first));
  if (!first) return { ready: true, lookups: {} as Lookups };
  return { ready: Boolean(query.data), lookups: { [first[0]]: (query.data ?? []).map(first[1].map) } as Lookups };
}

export function ResourceEdit({ id }: { id: string }) {
  const resource = resources[id]!;
  const { recordId } = useParams();
  const isNew = recordId === 'new';
  const navigate = useNavigate();
  const { ready, lookups } = useLookups(resource);
  /* Users have no single-record endpoint; take the row from the list. */
  const single = useGet<Row | Row[]>(id === 'users' ? resource.endpoint : `${resource.endpoint}/${recordId}`, !isNew);
  const row = isNew ? undefined : Array.isArray(single.data) ? single.data.find((r) => r.id === recordId) : single.data;

  const save = useAction(
    (values: FieldValues) => {
      const body = { ...values, ...('publishAt' in values && { publishAt: values.publishAt ? new Date(values.publishAt as string).toISOString() : null }) };
      return api(isNew ? resource.endpoint : `${resource.endpoint}/${recordId}`, { method: isNew ? 'POST' : 'PUT', body });
    },
    'Saved',
    () => void navigate(`/admin/${id}`),
  );
  const remove = useAction(() => api(`${resource.endpoint}/${recordId}`, { method: 'DELETE' }), 'Deleted', () => void navigate(`/admin/${id}`));
  const reset2fa = useAction(() => api(`/admin/users/${recordId}/reset-2fa`, { method: 'POST' }), 'Two-factor authentication reset');
  const preview = row && resource.previewUrl?.(row);

  return (
    <>
      <Heading title={`${isNew ? 'New' : 'Edit'} ${resource.singular}`}>
        {preview && <a className="btn btn-outline btn-sm" href={`${preview}?preview=1`} target="_blank" rel="noreferrer">Preview saved version</a>}
        <Link className="btn btn-outline btn-sm" to={`/admin/${id}`}>Back</Link>
      </Heading>
      {!ready || (!isNew && !row) ? (
        !isNew && single.isError ? <Load query={single}>{() => null}</Load> : <p role="status">Loading…</p>
      ) : (
        <div className="panel">
          <SchemaForm
            key={recordId}
            fields={resource.fields(lookups, row)}
            schema={resource.schema}
            values={row ? resource.toForm(row) : resource.empty(lookups)}
            onSubmit={(v) => save.mutateAsync(v)}
          >
            {!isNew && id === 'users' && row?.totpEnabled && (
              <button type="button" className="btn btn-outline" onClick={() => window.confirm('Turn off two-factor authentication for this user?') && reset2fa.mutate()}>Reset 2FA</button>
            )}
            {!isNew && (
              <button type="button" className="btn btn-danger ml-auto" onClick={() => window.confirm(`Delete this ${resource.singular}?`) && remove.mutate()}>Delete</button>
            )}
          </SchemaForm>
        </div>
      )}
    </>
  );
}
