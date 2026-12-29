/* Entry for Vercel Functions: the same Express application, without listening on a port. */
import { createApp } from './app';

export default createApp(null);
