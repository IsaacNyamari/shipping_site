import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { headTags, type AppPayload, type SeoData } from '@eg/shared';
import type { ViteDevServer } from 'vite';
import { env } from './env';

type RenderFn = (payload: AppPayload) => string;

const escape = (v: string) => v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** JSON that is safe inside a <script> element. */
const json = (v: unknown) => JSON.stringify(v).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

function head(seo: SeoData) {
  const tags = headTags(seo).map(
    ({ tag, attrs }) => `<${tag} data-seo ${Object.entries(attrs).map(([k, v]) => `${k}="${escape(v)}"`).join(' ')}>`,
  );
  const ld = seo.jsonLd.map((block) => `<script data-seo type="application/ld+json">${json(block)}</script>`);
  return [`<title>${escape(seo.title)}</title>`, ...tags, ...ld].join('\n    ');
}

export function createRenderer(vite: ViteDevServer | null) {
  let cachedTemplate = '';
  let cachedRender: RenderFn | null = null;

  async function template(url: string) {
    if (vite) return vite.transformIndexHtml(url, await readFile(path.join(env.webRoot, 'index.html'), 'utf8'));
    cachedTemplate ||= await readFile(path.join(env.webRoot, 'dist/client/index.html'), 'utf8');
    return cachedTemplate;
  }

  async function renderer(): Promise<RenderFn> {
    if (vite) return (await vite.ssrLoadModule('/src/entry-server.tsx')).render as RenderFn;
    cachedRender ??= ((await import(pathToFileURL(path.join(env.webRoot, 'dist/server/entry-server.js')).href)) as { render: RenderFn }).render;
    return cachedRender;
  }

  const fill = (html: string, lang: string, headHtml: string, app: string, data: string) =>
    html
      .replace('lang="en"', () => `lang="${lang}"`)
      .replace('<!--head-->', () => headHtml)
      .replace('<!--app-->', () => app)
      .replace('<!--data-->', () => data);

  return {
    async page(payload: AppPayload) {
      const [html, render] = await Promise.all([template(payload.url), renderer()]);
      return fill(
        html,
        payload.site.locale,
        head(payload.resolved.seo),
        render(payload),
        `<script type="application/json" id="app-data">${json(payload)}</script>`,
      );
    },
    /** The administration application renders in the browser only and is never indexed. */
    async admin(url: string) {
      return fill(await template(url), 'en', '<title>Administration</title>\n    <meta name="robots" content="noindex, nofollow">', '', '');
    },
  };
}
