import type { AppPayload } from '@eg/shared';
import '@fontsource-variable/source-sans-3';
import '@fontsource-variable/source-serif-4';
import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { App } from './App';
import './styles.css';

const root = document.getElementById('root')!;
const data = document.getElementById('app-data')?.textContent;
const payload = data ? (JSON.parse(data) as AppPayload) : null;
const app = (
  <StrictMode>
    <BrowserRouter>
      <App payload={payload} />
    </BrowserRouter>
  </StrictMode>
);

if (payload) hydrateRoot(root, app);
else createRoot(root).render(app);
