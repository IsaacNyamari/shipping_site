import type { SessionUser } from '@eg/shared';
import { useMutation, useQuery, useQueryClient, type UseQueryResult } from '@tanstack/react-query';
import { createContext, useContext, type ReactNode } from 'react';
import { api, ApiError } from '../lib/api';

export const UserContext = createContext<SessionUser | null>(null);
export const useUser = () => useContext(UserContext)!;
export const useCan = () => {
  const user = useUser();
  return (permission: string) => user.permissions.includes(permission);
};

export const ToastContext = createContext<(message: string, isError?: boolean) => void>(() => {});
export const useToast = () => useContext(ToastContext);

export const useGet = <T,>(path: string, enabled = true) =>
  useQuery({ queryKey: ['admin', path], queryFn: () => api<T>(path), enabled, staleTime: 0 });

export const errorText = (e: unknown) => {
  if (!(e instanceof ApiError)) return 'Could not reach the server';
  const detail = Object.entries(e.fields).map(([k, v]) => `${k}: ${v.replace('validation.', '')}`).join('; ');
  return detail ? `${e.message} (${detail})` : e.message;
};

/** Mutation that reports its outcome and refreshes every admin query. */
export function useAction<T = void>(run: (input: T) => Promise<unknown>, success: string, after?: (result: unknown) => void) {
  const client = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: run,
    onSuccess: async (result) => {
      toast(success);
      await client.invalidateQueries({ queryKey: ['admin'] });
      after?.(result);
    },
    onError: (e) => toast(errorText(e), true),
  });
}

export function Load<T>({ query, children }: { query: UseQueryResult<T>; children: (data: T) => ReactNode }) {
  if (query.isPending) return <p role="status" className="py-8 text-slate-600">Loading…</p>;
  if (query.isError) {
    return (
      <div role="alert" className="panel">
        <p className="error mb-3">{errorText(query.error)}</p>
        <button className="btn btn-outline btn-sm" onClick={() => void query.refetch()}>Try again</button>
      </div>
    );
  }
  return children(query.data);
}

export const Heading = ({ title, children }: { title: string; children?: ReactNode }) => (
  <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
    <h1 className="text-2xl md:text-3xl">{title}</h1>
    <div className="flex flex-wrap gap-2">{children}</div>
  </div>
);

export const Empty = ({ children }: { children: ReactNode }) => <p className="panel text-slate-600">{children}</p>;

export function Table({ head, rows }: { head: string[]; rows: { key: string; cells: ReactNode[] }[] }) {
  if (!rows.length) return <Empty>Nothing here yet.</Empty>;
  return (
    <div className="panel overflow-x-auto !p-0">
      <table className="table">
        <thead><tr>{head.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody>{rows.map((r) => <tr key={r.key}>{r.cells.map((c, i) => <td key={i}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

export const Badge = ({ value }: { value: string }) => {
  const tone = /PUBLISHED|SUCCESS|COMPLETED|configured|yes/i.test(value) && !/not/i.test(value)
    ? 'bg-green-100 text-green-900'
    : /FAILED|NEW/.test(value) ? 'bg-amber-100 text-amber-900' : 'bg-slate-100 text-slate-800';
  return <span className={`inline-block rounded-sm px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${tone}`}>{value.replace(/_/g, ' ')}</span>;
};

export const dateTime = (v: string | null | undefined) => (v ? new Date(v).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }) : '—');
