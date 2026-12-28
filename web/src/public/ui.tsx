import type { ImageData } from '@eg/shared';
import { m, useAnimationControls, useInView } from 'framer-motion';
import { useEffect, useRef, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useSite } from './context';

/** Internal addresses use client navigation; everything else is a normal link. */
export function Anchor({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  if (/^\/(en|pt)(\/|$|\?)/.test(href)) {
    return (
      <Link to={href} className={className}>
        {children}
      </Link>
    );
  }
  const external = href.startsWith('http');
  return (
    <a href={href} className={className} {...(external && { target: '_blank', rel: 'noopener noreferrer' })}>
      {children}
    </a>
  );
}

/** Content is visible in the server HTML; only elements still below the fold are animated in. */
export function Reveal({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const hidden = useRef(false);
  const controls = useAnimationControls();
  const inView = useInView(ref, { once: true, margin: '0px 0px -60px 0px' });

  useEffect(() => {
    if (ref.current && ref.current.getBoundingClientRect().top > window.innerHeight) {
      hidden.current = true;
      controls.set({ opacity: 0, y: 20 });
    }
  }, [controls]);

  useEffect(() => {
    if (inView && hidden.current) void controls.start({ opacity: 1, y: 0, transition: { duration: 0.45 } });
  }, [inView, controls]);

  return (
    <m.div ref={ref} className={className} initial={false} animate={controls}>
      {children}
    </m.div>
  );
}

/** Responsive photograph that fills its box, with AVIF offered before WebP. */
export function Photo({
  image, className = '', priority = false, sizes = '100vw',
}: {
  image: ImageData;
  className?: string;
  priority?: boolean;
  sizes?: string;
}) {
  return (
    <picture className="contents">
      {image.avifSrcSet && <source type="image/avif" srcSet={image.avifSrcSet} sizes={sizes} />}
      <img
        src={image.src}
        srcSet={image.srcSet}
        sizes={sizes}
        width={image.width}
        height={image.height}
        alt={image.alt}
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : 'auto'}
        decoding="async"
        className={`h-full w-full object-cover ${className}`}
      />
    </picture>
  );
}

/** Attribution is shown where the licence asks for it; the Unsplash licence does not. */
export function Credit({ image, className = '' }: { image: ImageData; className?: string }) {
  const { t } = useSite();
  if (!image.credit || image.license.startsWith('Unsplash')) return null;
  const text = `${t('common.photoCredit')}: ${image.credit}${image.license ? ` (${image.license})` : ''}`;
  return image.sourceUrl ? (
    <a href={image.sourceUrl} className={`text-xs underline ${className}`} target="_blank" rel="noopener noreferrer">{text}</a>
  ) : (
    <span className={`text-xs ${className}`}>{text}</span>
  );
}

export function Picture({
  image, className = '', priority = false, sizes = '100vw', credit = true,
}: {
  image: ImageData;
  className?: string;
  priority?: boolean;
  sizes?: string;
  credit?: boolean;
}) {
  return (
    <figure className="m-0 h-full">
      <Photo image={image} priority={priority} sizes={sizes} className={className} />
      {credit && (image.caption || (image.credit && !image.license.startsWith('Unsplash'))) && (
        <figcaption className="mt-2 flex flex-wrap gap-x-3 text-sm text-earth-600">
          {image.caption && <span>{image.caption}</span>}
          <Credit image={image} />
        </figcaption>
      )}
    </figure>
  );
}

const inline = (text: string): ReactNode[] =>
  text.split(/(\[[^\]]+\]\([^)\s]+\)|\*\*[^*]+\*\*)/g).map((part, i) => {
    const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(part);
    if (link && /^(https:\/\/|\/(?!\/)|mailto:|tel:)/.test(link[2]!)) {
      return (
        <Anchor key={i} href={link[2]!} className="link">
          {link[1]}
        </Anchor>
      );
    }
    if (part.startsWith('**')) return <strong key={i}>{part.slice(2, -2)}</strong>;
    return part;
  });

/**
 * Minimal safe markup: blank-line paragraphs, "## " and "### " headings, "- " lists,
 * **bold** and [links](/path). Text is never injected as HTML.
 */
export function RichText({ text, className = '' }: { text: string; className?: string }) {
  return (
    <div className={`space-y-4 ${className}`}>
      {text.split(/\n{2,}/).map((chunk, i) => {
        const block = chunk.trim();
        if (!block) return null;
        if (block.startsWith('### ')) return <h3 key={i}>{block.slice(4)}</h3>;
        if (block.startsWith('## ')) return <h2 key={i} className="pt-3">{block.slice(3)}</h2>;
        const lines = block.split('\n');
        if (lines.every((l) => l.startsWith('- '))) {
          return (
            <ul key={i} className="list-disc space-y-1 pl-6">
              {lines.map((l, j) => (
                <li key={j}>{inline(l.slice(2))}</li>
              ))}
            </ul>
          );
        }
        return <p key={i}>{inline(block)}</p>;
      })}
    </div>
  );
}

/** Original decorative line work used behind dark panels when no photograph has been chosen. */
export function ChartLines() {
  return (
    <svg aria-hidden="true" className="absolute inset-0 h-full w-full text-gold-500/25" viewBox="0 0 800 400" preserveAspectRatio="xMidYMid slice" fill="none" stroke="currentColor">
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <path key={i} d={`M-20 ${210 + i * 34}C140 ${120 + i * 40} 300 ${330 + i * 16} 470 ${200 + i * 30}S700 ${60 + i * 44} 830 ${110 + i * 40}`} />
      ))}
      <circle cx="640" cy="120" r="54" />
      <circle cx="640" cy="120" r="82" strokeDasharray="3 7" />
      <path d="M640 22v196M542 120h196" />
    </svg>
  );
}
