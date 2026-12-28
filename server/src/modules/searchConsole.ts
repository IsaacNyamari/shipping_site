import { createSign } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { env } from '../env';
import { HttpError } from '../lib/errors';
import { logger } from '../lib/logger';

export const searchConsoleConfigured = () => Boolean(env.GOOGLE_SERVICE_ACCOUNT_FILE);

const b64 = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');

async function accessToken(): Promise<string> {
  const account = JSON.parse(await readFile(env.GOOGLE_SERVICE_ACCOUNT_FILE, 'utf8')) as {
    client_email: string;
    private_key: string;
  };
  const now = Math.floor(Date.now() / 1000);
  const unsigned = `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64({
    iss: account.client_email,
    scope: 'https://www.googleapis.com/auth/webmasters.readonly',
    aud: 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3600,
  })}`;
  const signature = createSign('RSA-SHA256').update(unsigned).sign(account.private_key, 'base64url');
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: `${unsigned}.${signature}`,
    }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`Token request failed with ${res.status}`);
  return ((await res.json()) as { access_token: string }).access_token;
}

interface Row {
  keys: string[];
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

export async function searchConsoleReport(property: string) {
  try {
    const token = await accessToken();
    const base = `https://searchconsole.googleapis.com/webmasters/v3/sites/${encodeURIComponent(property)}`;
    const call = async <T>(path: string, body?: object): Promise<T> => {
      const res = await fetch(`${base}${path}`, {
        method: body ? 'POST' : 'GET',
        headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(15_000),
      });
      if (!res.ok) throw new Error(`Search Console responded ${res.status}`);
      return (await res.json()) as T;
    };
    const day = (offset: number) => new Date(Date.now() - offset * 86_400_000).toISOString().slice(0, 10);
    const range = { startDate: day(30), endDate: day(2) };
    const [totals, queries, sitemaps] = await Promise.all([
      call<{ rows?: Row[] }>('/searchAnalytics/query', range),
      call<{ rows?: Row[] }>('/searchAnalytics/query', { ...range, dimensions: ['query'], rowLimit: 50 }),
      call<{ sitemap?: { path: string; lastDownloaded?: string; errors?: string; warnings?: string }[] }>('/sitemaps'),
    ]);
    return {
      range,
      totals: totals.rows?.[0] ?? null,
      queries: queries.rows ?? [],
      sitemaps: sitemaps.sitemap ?? [],
    };
  } catch (err) {
    logger.warn({ err }, 'Search Console request failed');
    throw new HttpError(502, 'Search Console could not be reached. Check the service account access and property name.');
  }
}
