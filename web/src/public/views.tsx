import type { PageData } from '@eg/shared';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { Blocks } from './Blocks';
import { ContactList, LocationMap } from './Contact';
import { formatDate, useSite } from './context';
import { EnquiryForm } from './EnquiryForm';
import { Anchor, ChartLines, Credit, Photo, Picture, RichText } from './ui';

type Of<K extends PageData['kind']> = Extract<PageData, { kind: K }>;

function Breadcrumbs({ page }: { page: PageData }) {
  const { t } = useSite();
  if (page.breadcrumbs.length < 2) return null;
  return (
    <nav aria-label={t('nav.breadcrumb')} className="mb-5 text-sm">
      <ol className="flex flex-wrap gap-2">
        {page.breadcrumbs.map((c, i) => (
          <li key={c.href} className="flex gap-2">
            {i > 0 && <span aria-hidden>/</span>}
            {i === page.breadcrumbs.length - 1 ? (
              <span aria-current="page">{c.label}</span>
            ) : (
              <Link to={c.href} className="underline underline-offset-4">{c.label}</Link>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** Page title over its own photograph; a drawn panel where none has been chosen. */
function PageHeader({ page }: { page: PageData }) {
  const image = page.image;
  return (
    <div className={`relative isolate flex overflow-hidden bg-navy-900 text-white ${image ? 'min-h-[24rem] items-end md:min-h-[30rem]' : ''}`}>
      {image ? (
        <>
          <div className="hero-drift absolute inset-0 -z-10"><Photo image={image} priority /></div>
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-navy-950/90 via-navy-950/50 to-navy-950/10" />
        </>
      ) : (
        <ChartLines />
      )}
      <div className="wrap relative py-10 md:py-14">
        <Breadcrumbs page={page} />
        <h1 className="rise max-w-3xl">{page.title}</h1>
        {page.intro && <p className="rise rise-2 mt-4 max-w-2xl text-lg text-sand-100">{page.intro}</p>}
        {image && <p className="mt-4 text-sand-200"><Credit image={image} /></p>}
      </div>
    </div>
  );
}

function Hero({ page }: { page: PageData }) {
  const { t } = useSite();
  const block = page.blocks.find((b) => b.type === 'hero');
  const image = block?.image ?? page.image;
  return (
    <div className="relative isolate flex min-h-[34rem] items-end overflow-hidden bg-navy-900 text-white md:min-h-[min(46rem,88vh)]">
      {image ? (
        <>
          <div className="hero-drift absolute inset-0 -z-10"><Photo image={image} priority /></div>
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-navy-950/92 via-navy-950/65 to-navy-950/15" />
          <div className="absolute inset-x-0 bottom-0 -z-10 h-1/2 bg-gradient-to-t from-navy-950/80 to-transparent" />
        </>
      ) : (
        <ChartLines />
      )}
      <div className="wrap relative py-14 md:py-24">
        <p className="eyebrow rise text-gold-500">{t('home.heroEyebrow')}</p>
        <h1 className="rise mt-4 max-w-3xl text-4xl md:text-6xl">{block?.heading || page.title}</h1>
        <p className="rise rise-2 mt-6 max-w-2xl text-lg text-sand-100 md:text-xl">{block?.body || page.intro}</p>
        {block && (
          <div className="rise rise-3 mt-9 flex flex-wrap gap-3">
            {block.href && <Anchor href={block.href} className="btn btn-gold">{block.label}</Anchor>}
            {block.href2 && <Anchor href={block.href2} className="btn btn-outline">{block.label2}</Anchor>}
          </div>
        )}
        {image && <p className="mt-5 text-sand-200"><Credit image={image} /></p>}
      </div>
    </div>
  );
}

function RelatedDivisions({ current }: { current: string }) {
  const { site, t } = useSite();
  const at = site.divisions.findIndex((d) => d.href === current);
  if (at < 0) return null;
  const related = [1, 2, 3].map((n) => site.divisions[(at + n) % site.divisions.length]!).filter((d) => d.href !== current);
  return (
    <section className="section bg-sand-50">
      <div className="wrap">
        <h2 className="rule mb-8">{t('division.related')}</h2>
        <ul className="grid gap-6 md:grid-cols-3">
          {related.map((d) => (
            <li key={d.href}>
              <Link to={d.href} className="group block">
                {d.image && (
                  <div className="mb-3 aspect-[16/10] overflow-hidden bg-sand-200">
                    <Photo image={d.image} sizes="(min-width: 768px) 33vw, 100vw" className="transition-transform duration-700 group-hover:scale-105" />
                  </div>
                )}
                <h3 className="group-hover:text-green-700">{d.title}</h3>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function CompanyDetails() {
  const { site, t, locale } = useSite();
  const c = site.company;
  if (!c.showLicence) return null;
  const categories = (locale === 'pt' ? c.licensedCategoriesPt : c.licensedCategoriesEn).split('\n').filter(Boolean);
  return (
    <section className="section border-t border-sand-200">
      <div className="wrap grid gap-10 md:grid-cols-2">
        <div>
          <h2>{t('company.details')}</h2>
          <dl className="mt-4">
            {([['company.registered', c.legalName], ['company.nuit', c.nuit], ['company.licence', c.licenceNumber], ['company.licenceDate', c.licenceDate && formatDate(c.licenceDate, locale)]] as const).map(
              ([key, value]) => value && (
                <div key={key} className="grid grid-cols-2 gap-4 border-b border-sand-200 py-2">
                  <dt className="font-semibold">{t(key)}</dt>
                  <dd>{value}</dd>
                </div>
              ),
            )}
          </dl>
        </div>
        <div>
          <h2>{t('company.categories')}</h2>
          <ul className="mt-4 list-disc space-y-1 pl-5">{categories.map((x) => <li key={x}>{x}</li>)}</ul>
        </div>
      </div>
    </section>
  );
}

function StandardPage({ page }: { page: Of<'page'> }) {
  const { t } = useSite();
  const type = page.pageType;
  const hasEnquiry = page.blocks.some((b) => b.type === 'enquiry');
  return (
    <>
      {type === 'HOME' ? <Hero page={page} /> : <PageHeader page={page} />}
      {page.services.length > 0 && (
        <section className="border-b border-sand-200 bg-sand-100 py-12 md:py-16">
          <ul className="wrap grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {page.services.map((s) => (
              <li key={s.name} className="border-t-2 border-gold-500 pt-4">
                <h2 className="text-xl md:text-xl">{s.name}</h2>
                <p className="mt-2 text-base">{s.description}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
      <Blocks blocks={page.blocks} />
      {type === 'ABOUT' && <CompanyDetails />}
      {(type === 'CONTACT' || type === 'DIVISION') && !hasEnquiry && (
        <section className="section" id="enquiry">
          <div className="wrap grid gap-10 md:grid-cols-[1fr_1.6fr]">
            <div>
              {type === 'CONTACT' ? <ContactList /> : <h2>{t('form.title')}</h2>}
            </div>
            <div>
              {type === 'CONTACT' && <h2 className="mb-5">{t('form.title')}</h2>}
              <EnquiryForm />
            </div>
          </div>
        </section>
      )}
      {type === 'CONTACT' && <LocationMap />}
      {type === 'DIVISION' && <RelatedDivisions current={page.alternates[page.locale] ?? ''} />}
    </>
  );
}

function Products({ page }: { page: Of<'products'> }) {
  const { site, t } = useSite();
  const [params] = useSearchParams();
  const active = page.categories.find((c) => c.slug === params.get('category'));
  const products = page.products.filter((p) => !active || p.categorySlug === active.slug);
  const base = site.paths.PRODUCTS!;
  const chip = (selected: boolean) => `inline-block border px-3 py-1.5 text-sm font-semibold ${selected ? 'border-green-800 bg-green-800 text-white' : 'border-sand-200 hover:border-green-800'}`;
  return (
    <>
      <PageHeader page={page} />
      <section className="section">
        <div className="wrap">
          <nav aria-label={t('products.filter')}>
            <ul className="flex flex-wrap gap-2">
              <li><Link to={base} className={chip(!active)}>{t('common.all')}</Link></li>
              {page.categories.map((c) => (
                <li key={c.slug}><Link to={`${base}?category=${c.slug}`} className={chip(active?.slug === c.slug)}>{c.name}</Link></li>
              ))}
            </ul>
          </nav>
          {active?.description && <RichText text={active.description} className="mt-6 max-w-2xl" />}
          {products.length === 0 ? (
            <div className="mt-8 bg-sand-100 p-8">
              <p>{t('products.empty')}</p>
              {site.paths.CONTACT && (
                <Link className="btn btn-primary mt-4" to={`${site.paths.CONTACT}${active ? `?subject=${encodeURIComponent(active.name)}` : ''}`}>{t('nav.enquire')}</Link>
              )}
            </div>
          ) : (
            <ul className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {products.map((p) => (
                <li key={p.href} className="border-t border-earth-600/30 pt-4">
                  <Link to={p.href} className="group block">
                    {p.image && <div className="mb-3 aspect-[4/3] overflow-hidden"><Picture image={p.image} credit={false} sizes="(min-width: 1024px) 33vw, 100vw" /></div>}
                    <p className="eyebrow">{p.category}</p>
                    <h2 className="mt-1 text-xl group-hover:text-green-700 md:text-xl">{p.name}</h2>
                    <p className="mt-2 text-base">{p.excerpt}</p>
                    <p className="mt-2 text-sm font-semibold">{t(`availability.${p.availability}`)}</p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
      <Blocks blocks={page.blocks} />
    </>
  );
}

function Product({ page }: { page: Of<'product'> }) {
  const { site, t } = useSite();
  const p = page.product;
  const [index, setIndex] = useState(0);
  const image = p.images[index] ?? p.images[0];
  const facts = [
    [t('products.category'), p.category],
    [t('products.availability'), t(`availability.${p.availability}`)],
    [t('products.origin'), p.origin],
    [t('products.packaging'), p.packaging],
    [t('products.minimumOrder'), p.minimumOrder],
  ].filter(([, v]) => v);
  return (
    <article className="wrap section">
      <Breadcrumbs page={page} />
      <div className="grid gap-10 lg:grid-cols-2">
        <div>
          <h1>{p.name}</h1>
          <RichText text={p.description} className="mt-4" />
          {site.paths.CONTACT && (
            <Link className="btn btn-primary mt-6" to={`${site.paths.CONTACT}?subject=${encodeURIComponent(p.name)}`}>{t('products.enquire')}</Link>
          )}
        </div>
        <div>
          {image && <div className="aspect-[4/3]"><Picture image={image} priority sizes="(min-width: 1024px) 50vw, 100vw" /></div>}
          {p.images.length > 1 && (
            <div className="mt-6 flex flex-wrap gap-2">
              {p.images.map((img, i) => (
                <button key={img.src} onClick={() => setIndex(i)} aria-pressed={i === index} aria-label={img.alt || `${p.name} ${i + 1}`} className="size-20 cursor-pointer border-2 border-transparent aria-pressed:border-green-800">
                  <img src={img.src} alt="" className="h-full w-full object-cover" loading="lazy" width="80" height="80" />
                </button>
              ))}
            </div>
          )}
          <dl className="mt-6">
            {facts.map(([k, v]) => (
              <div key={k} className="grid grid-cols-2 gap-4 border-b border-sand-200 py-2"><dt className="font-semibold">{k}</dt><dd>{v}</dd></div>
            ))}
          </dl>
          {p.specifications.length > 0 && (
            <>
              <h2 className="mt-8 text-xl md:text-xl">{t('products.specifications')}</h2>
              <table className="table mt-2">
                <tbody>{p.specifications.map((s) => <tr key={s.label}><th scope="row">{s.label}</th><td>{s.value}</td></tr>)}</tbody>
              </table>
            </>
          )}
        </div>
      </div>
    </article>
  );
}

function Insights({ page }: { page: Of<'insights'> }) {
  const { t, locale } = useSite();
  return (
    <>
      <PageHeader page={page} />
      <section className="section">
        <div className="wrap">
          {page.articles.length === 0 ? (
            <p>{t('insights.empty')}</p>
          ) : (
            <ul className="divide-y divide-sand-200">
              {page.articles.map((a) => (
                <li key={a.href} className="grid gap-5 py-8 md:grid-cols-[16rem_1fr]">
                  <div>{a.image && <Picture image={a.image} credit={false} sizes="16rem" />}</div>
                  <div>
                    <p className="text-sm text-earth-600">{formatDate(a.publishedAt, locale)} · {a.categories.join(', ')}</p>
                    <h2 className="mt-1"><Link to={a.href} className="hover:text-green-700">{a.title}</Link></h2>
                    <p className="mt-2">{a.excerpt}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
      <Blocks blocks={page.blocks} />
    </>
  );
}

function Article({ page }: { page: Of<'article'> }) {
  const { t, locale } = useSite();
  const a = page.article;
  return (
    <article className="section mx-auto max-w-3xl px-5">
      <Breadcrumbs page={page} />
      <h1>{page.title}</h1>
      <p className="mt-3 text-sm text-earth-600">
        {t('insights.by')} {a.author} · {t('insights.published')} <time dateTime={a.publishedAt}>{formatDate(a.publishedAt, locale)}</time>
        {a.updatedAt.slice(0, 10) !== a.publishedAt.slice(0, 10) && <> · {t('insights.updated')} <time dateTime={a.updatedAt}>{formatDate(a.updatedAt, locale)}</time></>}
      </p>
      {page.image && <div className="mt-6"><Picture image={page.image} priority sizes="(min-width: 768px) 48rem, 100vw" /></div>}
      <RichText text={a.body} className="mt-8 text-lg" />
      {a.tags.length > 0 && <p className="mt-8 text-sm">{t('insights.tags')}: {a.tags.join(', ')}</p>}
    </article>
  );
}

function SearchPage({ page }: { page: Of<'search'> }) {
  const { site, t } = useSite();
  const navigate = useNavigate();
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const q = String(new FormData(e.currentTarget).get('q') ?? '');
    void navigate(`${site.paths.SEARCH}?q=${encodeURIComponent(q)}`);
  };
  return (
    <>
      <PageHeader page={page} />
      <section className="section">
        <div className="wrap max-w-3xl">
          <form role="search" action={site.paths.SEARCH} onSubmit={submit} className="flex gap-2">
            <label className="sr-only" htmlFor="q">{t('search.label')}</label>
            <input id="q" name="q" type="search" key={page.query} defaultValue={page.query} className="field" placeholder={t('search.label')} />
            <button className="btn btn-primary">{t('search.button')}</button>
          </form>
          <div aria-live="polite" className="mt-6">
            {page.query.length < 2 ? (
              <p>{t('search.prompt')}</p>
            ) : page.results.length === 0 ? (
              <p>{t('search.none')} “{page.query}”.</p>
            ) : (
              <>
                <h2 className="text-xl md:text-xl">{t('search.results')} “{page.query}”</h2>
                <ul className="mt-3 divide-y divide-sand-200">
                  {page.results.map((r) => (
                    <li key={r.href} className="py-4">
                      <Link to={r.href} className="link text-lg">{r.title}</Link>
                      <p className="text-base">{r.excerpt}</p>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </div>
      </section>
    </>
  );
}

export function PageView({ page }: { page: PageData }) {
  const { site, t, locale } = useSite();
  switch (page.kind) {
    case 'page':
      return <StandardPage page={page} />;
    case 'products':
      return <Products page={page} />;
    case 'product':
      return <Product key={page.product.name} page={page} />;
    case 'insights':
      return <Insights page={page} />;
    case 'article':
      return <Article page={page} />;
    case 'search':
      return <SearchPage page={page} />;
    case 'sitemap':
      return (
        <>
          <PageHeader page={page} />
          <div className="wrap section grid gap-10 sm:grid-cols-2">
            {page.groups.map((g) => (
              <section key={g.heading}>
                <h2>{g.heading}</h2>
                <ul className="mt-3 space-y-2">{g.links.map((l) => <li key={l.href}><Link className="link" to={l.href}>{l.label}</Link></li>)}</ul>
              </section>
            ))}
          </div>
        </>
      );
    case 'notFound':
      return (
        <div className="wrap section text-center">
          <p className="eyebrow">404</p>
          <h1 className="mt-2">{page.title}</h1>
          <p className="mt-4">{page.intro}</p>
          <div className="mt-6 flex justify-center gap-3">
            <Link to={`/${locale}/`} className="btn btn-primary">{t('notFound.home')}</Link>
            {site.paths.SEARCH && <Link to={site.paths.SEARCH} className="btn btn-outline">{t('nav.search')}</Link>}
          </div>
        </div>
      );
  }
}
