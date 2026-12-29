/*
 * Where processed images live. With BLOB_READ_WRITE_TOKEN set (Vercel) they go to Vercel Blob,
 * otherwise to the local upload folder. Either way they are served from /uploads/<name>.
 */
import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import type { ReadableStream } from 'node:stream/web';
import { del, get, put } from '@vercel/blob';
import express, { type RequestHandler } from 'express';
import { env } from '../env';

const PREFIX = 'uploads/';
const YEAR = 31_536_000;

export const usesBlob = Boolean(env.BLOB_READ_WRITE_TOKEN);
const token = env.BLOB_READ_WRITE_TOKEN;

export async function saveFile(name: string, data: Buffer, contentType: string) {
  if (usesBlob) {
    await put(PREFIX + name, data, { access: 'public', addRandomSuffix: false, contentType, token });
    return;
  }
  await mkdir(env.uploadDir, { recursive: true });
  await writeFile(path.join(env.uploadDir, name), data);
}

export async function deleteFiles(names: string[]) {
  if (usesBlob) {
    if (names.length) await del(names.map((name) => PREFIX + name), { token });
    return;
  }
  await Promise.all(names.map((name) => rm(path.join(env.uploadDir, name), { force: true })));
}

/* Proxied, not redirected, so images stay same-origin under the Content-Security-Policy. */
const serveBlob: RequestHandler = async (req, res) => {
  const name = req.path.slice(1);
  const found = /^[a-z0-9-]+\.(webp|avif)$/.test(name) ? await get(PREFIX + name, { access: 'public', token }) : null;
  if (!found?.stream) {
    res.status(404).end();
    return;
  }
  res.set({
    'Content-Type': found.blob.contentType,
    /* File names carry a random part and are never rewritten, so the CDN may keep them. */
    'Cache-Control': `public, max-age=2592000, s-maxage=${YEAR}, immutable`,
  });
  Readable.fromWeb(found.stream as ReadableStream).pipe(res);
};

export const serveUploads: RequestHandler = usesBlob
  ? serveBlob
  : express.static(env.uploadDir, { immutable: true, maxAge: '30d', fallthrough: false, index: false });
