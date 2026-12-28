import type { RenderBlock } from '@eg/shared';
import { ArrowRight, FileCheck2, Globe2, Languages, MapPin, Package, Ship } from 'lucide-react';
import { Link } from 'react-router';
import { useSite } from './context';
import { EnquiryForm } from './EnquiryForm';
import { Gallery } from './Gallery';
import { Anchor, Credit, Photo, Picture, Reveal, RichText } from './ui';

const Action = ({ href, label, className }: { href: string; label: string; className: string }) =>
  href && label ? (
    <Anchor href={href} className={className}>
      {label} <ArrowRight size={18} aria-hidden />
    </Anchor>
  ) : null;

function DivisionIndex({ block }: { block: RenderBlock }) {
  const { site, t } = useSite();
  return (
    <section className="section bg-sand-50">
      <div className="wrap">
        <div className="section-head">
          <h2>{block.heading}</h2>
          {block.body && <RichText text={block.body} className="max-w-xl text-lg" />}
        </div>
        <ul className="mt-10 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {site.divisions.map((d, i) => {
            /* The primary licensed activity leads with a large photograph. */
            const lead = i === 0;
            return (
              <li key={d.href} className={lead ? 'sm:col-span-2 lg:row-span-2' : ''}>
                <Link to={d.href} className={`group flex h-full flex-col ${lead && d.image ? 'relative min-h-[24rem] justify-end overflow-hidden bg-navy-900 p-6 text-white md:p-8' : ''}`}>
                  {d.image && (
                    <span className={lead ? 'absolute inset-0' : 'mb-4 block aspect-[4/3] overflow-hidden bg-sand-200'}>
                      <Photo image={d.image} sizes={lead ? '(min-width: 1024px) 66vw, 100vw' : '(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw'} className="transition-transform duration-700 group-hover:scale-105" />
                    </span>
                  )}
                  {lead && d.image && <span className="absolute inset-0 bg-gradient-to-t from-navy-950/95 via-navy-950/50 to-transparent" />}
                  <span className="relative block">
                    <h3 className={lead ? 'text-2xl md:text-3xl' : 'group-hover:text-green-700'}>{d.title}</h3>
                    <span className={`mt-2 block text-base ${lead && d.image ? 'max-w-xl text-sand-100' : ''}`}>{d.intro}</span>
                    <span className={`mt-3 inline-flex items-center gap-1 text-sm font-semibold ${lead && d.image ? 'text-gold-500' : 'text-green-800'}`}>
                      {t('common.readMore')} <ArrowRight size={15} aria-hidden className="transition-transform group-hover:translate-x-1" />
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

/** Consecutive feature blocks: alternating picture rows, or a ruled index when there are no pictures. */
function Features({ blocks }: { blocks: RenderBlock[] }) {
  const pictured = blocks.some((b) => b.image);
  return (
    <section className="section">
      <div className={`wrap ${pictured ? 'space-y-20' : 'divide-y divide-sand-200 border-y border-sand-200'}`}>
        {blocks.map((b, i) => (
          <Reveal key={b.heading} className={pictured ? 'grid items-center gap-8 md:grid-cols-12 md:gap-12' : 'grid gap-3 py-8 md:grid-cols-[1fr_1.6fr] md:gap-10'}>
            {b.image && (
              <div className={`md:col-span-7 ${i % 2 ? 'md:order-2' : ''}`}>
                <div className="aspect-[4/3] overflow-hidden bg-sand-200">
                  <Photo image={b.image} sizes="(min-width: 768px) 58vw, 100vw" />
                </div>
                {(b.image.caption || b.image.credit) && (
                  <p className="mt-2 text-sm text-earth-600">{b.image.caption} <Credit image={b.image} /></p>
                )}
              </div>
            )}
            {pictured ? null : <h2>{b.heading}</h2>}
            <div className={pictured ? 'md:col-span-5' : ''}>
              {pictured && <h2 className="rule mb-4">{b.heading}</h2>}
              <RichText text={b.body} className={pictured ? 'text-lg' : ''} />
              <Action href={b.href} label={b.label} className="link mt-5 inline-flex items-center gap-1" />
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

const CARD_ICONS = [Package, MapPin, FileCheck2, Languages, Ship, Globe2];

function Block({ block: b }: { block: RenderBlock }) {
  const { site, t } = useSite();
  switch (b.type) {
    case 'divisions':
      return <DivisionIndex block={b} />;
    case 'prose':
      return (
        <section className="section text-section">
          <Reveal className="wrap grid gap-6 md:grid-cols-[1fr_1.6fr] md:gap-12">
            <h2 className="rule self-start">{b.heading}</h2>
            <div>
              <RichText text={b.body} className="text-lg" />
              {b.image && <div className="mt-8"><Picture image={b.image} sizes="(min-width: 768px) 60vw, 100vw" /></div>}
              <Action href={b.href} label={b.label} className="link mt-4 inline-flex items-center gap-1" />
            </div>
          </Reveal>
        </section>
      );
    case 'list':
      return (
        <section className="section border-t border-sand-200">
          <Reveal className="wrap grid gap-6 md:grid-cols-[1fr_1.6fr] md:gap-12">
            <div>
              <h2 className="rule">{b.heading}</h2>
              {b.body && <RichText text={b.body} className="mt-4" />}
            </div>
            <ul className="grid content-start gap-x-8 sm:grid-cols-2">
              {b.items.map((item) => (
                <li key={item.title} className="flex gap-3 border-b border-sand-200 py-3">
                  <span aria-hidden className="mt-2.5 size-1.5 shrink-0 bg-gold-500" />
                  {item.href ? <Anchor href={item.href} className="link">{item.title}</Anchor> : item.title}
                </li>
              ))}
            </ul>
          </Reveal>
        </section>
      );
    case 'cards':
      return (
        <section className="section bg-navy-900 text-white">
          <Reveal className="wrap">
            <h2 className="rule">{b.heading}</h2>
            {b.body && <RichText text={b.body} className="mt-4 max-w-2xl" />}
            <ul className={`mt-10 grid gap-x-10 gap-y-10 sm:grid-cols-2 ${b.items.length === 2 ? '' : 'lg:grid-cols-4'}`}>
              {b.items.map((item, i) => {
                const Icon = CARD_ICONS[i % CARD_ICONS.length]!;
                return (
                  <li key={item.title} className="border-t border-white/20 pt-5">
                    <Icon size={28} strokeWidth={1.5} aria-hidden className="text-gold-500" />
                    <h3 className="mt-4">{item.href ? <Anchor href={item.href} className="underline">{item.title}</Anchor> : item.title}</h3>
                    <p className="mt-2 text-base text-sand-100">{item.text}</p>
                  </li>
                );
              })}
            </ul>
          </Reveal>
        </section>
      );
    case 'banner':
      return (
        <section className="relative isolate flex min-h-[28rem] items-end overflow-hidden bg-navy-900 text-white md:min-h-[34rem]">
          {b.image && <div className="absolute inset-0 -z-10"><Photo image={b.image} /></div>}
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-navy-950/95 via-navy-950/55 to-navy-950/10" />
          <Reveal className="wrap py-12 md:py-16">
            <h2 className="max-w-2xl text-3xl md:text-4xl">{b.heading}</h2>
            <RichText text={b.body} className="mt-4 max-w-2xl text-lg text-sand-100" />
            <Action href={b.href} label={b.label} className="btn btn-outline mt-6" />
          </Reveal>
        </section>
      );
    case 'gallery':
      return b.images.length ? (
        <section className="section border-t border-sand-200">
          <Reveal className="wrap">
            <h2 className="rule mb-8">{b.heading || t('gallery.heading')}</h2>
            <Gallery images={b.images} />
            <p className="mt-3 text-sm text-earth-600">{b.body || t('gallery.note')}</p>
          </Reveal>
        </section>
      ) : null;
    case 'cta':
      return (
        <section className="relative isolate overflow-hidden bg-green-900 py-16 text-white md:py-24">
          {b.image && (
            <>
              <div className="absolute inset-0 -z-10"><Photo image={b.image} /></div>
              <div className="absolute inset-0 -z-10 bg-green-900/85" />
            </>
          )}
          <div className="wrap flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div className="max-w-2xl">
              <h2 className="md:text-4xl">{b.heading}</h2>
              <RichText text={b.body} className="mt-3 text-lg text-sand-100" />
            </div>
            <Action href={b.href} label={b.label} className="btn btn-gold shrink-0" />
          </div>
        </section>
      );
    case 'enquiry':
      return (
        <section className="section bg-sand-100" id="enquiry">
          <div className="wrap grid gap-10 md:grid-cols-[1fr_1.6fr]">
            <div>
              <h2 className="rule">{b.heading}</h2>
              <RichText text={b.body} className="mt-4" />
              <p className="mt-6 flex gap-2 text-base"><MapPin size={20} aria-hidden className="shrink-0 text-gold-700" />{site.company.streetAddress}, {site.company.city}</p>
            </div>
            <div className="bg-white p-5 sm:p-8"><EnquiryForm /></div>
          </div>
        </section>
      );
    default:
      return null;
  }
}

export function Blocks({ blocks }: { blocks: RenderBlock[] }) {
  const groups: RenderBlock[][] = [];
  for (const block of blocks.filter((b) => b.type !== 'hero')) {
    const last = groups.at(-1);
    if (block.type === 'split' && last?.[0]?.type === 'split') last.push(block);
    else groups.push([block]);
  }
  return groups.map((group, i) =>
    group[0]!.type === 'split' ? <Features key={i} blocks={group} /> : <Block key={i} block={group[0]!} />,
  );
}
