import type { AppPayload } from '@eg/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Component, lazy, Suspense, useState, type ReactNode } from 'react';
import { Route, Routes } from 'react-router';
import { PublicApp } from './public/PublicApp';

const AdminApp = lazy(() => import('./admin/AdminApp'));

class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="wrap section" role="alert">
        <h1>Something went wrong</h1>
        <p className="my-4">Ocorreu um erro. Please reload the page.</p>
        <button className="btn btn-primary" onClick={() => window.location.reload()}>
          Reload / Recarregar
        </button>
      </div>
    );
  }
}

export function App({ payload }: { payload: AppPayload | null }) {
  const [client] = useState(
    () => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false } } }),
  );
  return (
    <ErrorBoundary>
      <QueryClientProvider client={client}>
        <Routes>
          <Route
            path="/admin/*"
            element={
              <Suspense fallback={<p className="p-8">Loading…</p>}>
                <AdminApp />
              </Suspense>
            }
          />
          <Route path="*" element={<PublicApp initial={payload} />} />
        </Routes>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
