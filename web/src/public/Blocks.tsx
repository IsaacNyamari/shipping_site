import type { RenderBlock } from '@eg/shared';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { useSite } from './context';
import { EnquiryForm } from './EnquiryForm';
import { Anchor, Picture, Reveal, RichText } from './ui';

const Action = ({ href, label, className }: { href: string; label: string; className: string }) =>
  href && label ? (
    <Anchor href={href} className={className}>
      {label} <ArrowRight size={18} aria-hidden />
    </Anchor>
  ) : null;

function DivisionIndex({ block }: { block: RenderBlock }) {
  const { site, t } = useSite();
  return (
    <section className="section bg-sand-100">
      <div className="wrap">
        <h2>{block.heading}</h2>
        {block.body && <RichText text={block.body} className="mt-3 max-w-2xl" />}
        <ul className="mt-8 grid gap-x-10 md:grid-cols-2 lg:grid-cols-3">
          {site.divisions.map((d) => (
            <li key={d.href} className="border-t border-earth-600/30">
              <Link to={d.href} className="group block h-full py-5">
                <h3 className="group-hover:text-green-700">{d.title}</h3>
                <p className="mt-2 text-base">{d.intro}</p>
                <span className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-green-800">
                  {t('common.readMore')} <ArrowRight size={15} aria-hidden className="transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
            </li>
          ))}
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
      <div className={`wrap ${pictured ? 'space-y-16' : 'divide-y divide-sand-200 border-y border-sand-200'}`}>
        {blocks.map((b, i) => (
          <Reveal key={b.heading} className={pictured ? 'grid items-center gap-8 md:grid-cols-2' : 'grid gap-3 py-8 md:grid-cols-[1fr_1.6fr] md:gap-10'}>
            {b.image && (
              <div className={`aspect-[4/3] overflow-hidden ${i % 2 ? 'md:order-2' : ''}`}>
                <Picture image={b.image} sizes="(min-width: 768px) 50vw, 100vw" />
              </div>
            )}
            {pictured ? null : <h2>{b.heading}</h2>}
            <div>
              {pictured && <h2 className="mb-3">{b.heading}</h2>}
              <RichText text={b.body} />
              <Action href={b.href} label={b.label} className="link mt-3 inline-flex items-center gap-1" />
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function Block({ block: b }: { block: RenderBlock }) {
  const { site } = useSite();
  switch (b.type) {
    case 'divisions':
      return <DivisionIndex block={b} />;
    case 'prose':
      return (
        <section className="section">
          <Reveal className="wrap grid gap-6 md:grid-cols-[1fr_1.6fr] md:gap-10">
            <h2>{b.heading}</h2>
            <div>
              <RichText text={b.body} />
              {b.image && <div className="mt-6"><Picture image={b.image} sizes="(min-width: 768px) 60vw, 100vw" /></div>}
              <Action href={b.href} label={b.label} className="link mt-3 inline-flex items-center gap-1" />
            </div>
          </Reveal>
        </section>
      );
    case 'list':
      return (
        <section className="section border-t border-sand-200">
          <Reveal className="wrap grid gap-6 md:grid-cols-[1fr_1.6fr] md:gap-10">
            <div>
              <h2>{b.heading}</h2>
              {b.body && <RichText text={b.body} className="mt-3" />}
            </div>
            <ul className="grid content-start gap-x-8 sm:grid-cols-2">
              {b.items.map((item) => (
                <li key={item.title} className="border-b border-sand-200 py-3">
                  {item.href ? <Anchor href={item.href} className="link">{item.title}</Anchor> : item.title}
                </li>
              ))}
            </ul>
          </Reveal>
        </section>
      );
    case 'cards':
      return (
        <section className="section bg-sand-50">
          <Reveal className="wrap">
            <h2>{b.heading}</h2>
            {b.body && <RichText text={b.body} className="mt-3 max-w-2xl" />}
            <ul className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {b.items.map((item) => (
                <li key={item.title} className="border-t-2 border-gold-500 pt-4">
                  <h3>{item.href ? <Anchor href={item.href} className="link">{item.title}</Anchor> : item.title}</h3>
                  <p className="mt-2 text-base">{item.text}</p>
                </li>
              ))}
            </ul>
          </Reveal>
        </section>
      );
    case 'cta':
      return (
        <section className="bg-green-900 py-14 text-white">
          <div className="wrap flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div className="max-w-2xl">
              <h2>{b.heading}</h2>
              <RichText text={b.body} className="mt-2 text-sand-100" />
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
              <h2>{b.heading}</h2>
              <RichText text={b.body} className="mt-3" />
              <p className="mt-6 text-base">{site.company.streetAddress}, {site.company.city}</p>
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
