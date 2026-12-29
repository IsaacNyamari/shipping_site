/* The static import makes Vercel bundle the server renderer and the packages it needs. */
import '../web/dist/server/entry-server.js';
import app from '../server/dist/vercel.js';

export default app;
