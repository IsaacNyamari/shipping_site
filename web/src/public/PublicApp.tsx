import { headTags, type AppPayload, type SeoData } from '@eg/shared';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { domAnimation, LazyMotion, m, MotionConfig } from 'framer-motion';
import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router';
import { api } from '../lib/api';
import { SiteContext } from './context';
import { Layout } from './Layout';
import { PageView } from './views';

function applyHead(seo: SeoData) {
  document.title = seo.title;
  document.head.querySelectorAll('[data-seo]').forEach((el) => el.remove());
  for (const { tag, attrs } of headTags(seo)) {
    const el = document.createElement(tag);
    el.setAttribute('data-seo', '');
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    document.head.append(el);
  }
  for (const block of seo.jsonLd) {
    const el = document.createElement('script');
    el.type = 'application/ld+json';
    el.setAttribute('data-seo', '');
    el.textContent = JSON.stringify(block);
    document.head.append(el);
  }
}

export function PublicApp({ initial }: { initial: AppPayload | null }) {
  const { pathname, search, hash } = useLocation();
  const url = pathname + search;
  const firstPath = useRef(pathname);
  const navigated = useRef(false);
  if (pathname !== firstPath.current) navigated.current = true;

  const { data, isError, refetch, isPlaceholderData } = useQuery({
    queryKey: ['page', url],
    queryFn: () => api<AppPayload>(`/public/page?url=${encodeURIComponent(url)}`),
    initialData: initial?.url === url ? initial : undefined,
    placeholderData: keepPreviousData,
  });

  useEffect(() => {
    if (!data || isPlaceholderData) return;
    document.documentElement.lang = data.site.locale;
    if (navigated.current) applyHead(data.resolved.seo);
  }, [data, isPlaceholderData]);

  useEffect(() => {
    if (!navigated.current) return;
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
    else window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname, hash]);

  if (isError) {
    return (
      <div className="wrap section" role="alert">
        <p className="mb-4">Something went wrong. / Ocorreu um erro.</p>
        <button className="btn btn-primary" onClick={() => void refetch()}>
          Try again / Tentar novamente
        </button>
      </div>
    );
  }
  if (!data) return <p className="wrap section" role="status">…</p>;

  return (
    <SiteContext.Provider value={data.site}>
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="user">
          <Layout alternates={data.resolved.page.alternates} loading={isPlaceholderData}>
            <m.div
              key={data.resolved.seo.canonical}
              initial={navigated.current ? { opacity: 0, y: 8 } : false}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
            >
              <PageView page={data.resolved.page} />
            </m.div>
          </Layout>
        </MotionConfig>
      </LazyMotion>
    </SiteContext.Provider>
  );
}
