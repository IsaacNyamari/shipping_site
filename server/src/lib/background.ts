import { waitUntil } from '@vercel/functions';

/** Runs work after the response. On Vercel this keeps the function alive until the work finishes. */
export const inBackground = (work: Promise<unknown>) => {
  if (process.env.VERCEL) waitUntil(work);
  else void work;
};
