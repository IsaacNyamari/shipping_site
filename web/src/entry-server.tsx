import type { AppPayload } from '@eg/shared';
import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router';
import { App } from './App';

export function render(payload: AppPayload): string {
  return renderToString(
    <StrictMode>
      <StaticRouter location={payload.url}>
        <App payload={payload} />
      </StaticRouter>
    </StrictMode>,
  );
}
