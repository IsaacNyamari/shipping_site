import { githubSchema, PERMISSIONS } from '@eg/shared';
import { useState } from 'react';
import type { FieldValues } from 'react-hook-form';
import { Link } from 'react-router';
import { api } from '../lib/api';
import { SchemaForm } from './form';
import { Badge, dateTime, Empty, Heading, Load, Table, useAction, useCan, useGet, useUser } from './ui';

interface Dashboard {
  enquiries: { total: number; new: number };
  published: { pages: number; products: number; articles: number };
  activity: { id: string; action: string; detail: string; createdAt: string; user: { name: string } | null }[];
  website: { url: string; environment: string; commit: string; indexable: boolean };
  deployment: { status: string; commitSha: string; createdAt: string } | null;
  seo: { googleVerification: boolean; analytics: boolean };
  integrations: { smtp: boolean; github: boolean };
  warnings: string[];
}

export function Overview() {
  const query = useGet<Dashboard>('/admin/dashboard');
  const yes = (v: boolean) => <Badge value={v ? 'configured' : 'not configured'} />;
  return (
    <>
      <Heading title="Overview" />
      <Load query={query}>
        {(d) => (
          <div className="space-y-6">
            {d.warnings.length > 0 && <ul className="rounded-sm border-l-4 border-amber-500 bg-amber-50 p-4 text-sm">{d.warnings.map((w) => <li key={w}>{w}</li>)}</ul>}
            <ul className="grid gap-4 sm:grid-cols-3 xl:grid-cols-5">
              {([['Enquiries', d.enquiries.total], ['New enquiries', d.enquiries.new], ['Published pages', d.published.pages], ['Published products', d.published.products], ['Published articles', d.published.articles]] as const).map(([label, value]) => (
                <li key={label} className="panel"><p className="text-sm text-slate-600">{label}</p><p className="font-serif text-3xl">{value}</p></li>
              ))}
            </ul>
            <div className="grid gap-6 lg:grid-cols-2">
              <dl className="panel space-y-2">
                <div className="flex justify-between"><dt>Website</dt><dd><a className="link" href="/" target="_blank" rel="noreferrer">{d.website.url}</a></dd></div>
                <div className="flex justify-between"><dt>Environment</dt><dd>{d.website.environment}{d.website.indexable ? '' : ' (not indexable)'}</dd></div>
                <div className="flex justify-between"><dt>Running commit</dt><dd>{d.website.commit.slice(0, 7) || '—'}</dd></div>
                <div className="flex justify-between"><dt>Last deployment</dt><dd>{d.deployment ? <><Badge value={d.deployment.status} /> {dateTime(d.deployment.createdAt)}</> : 'None recorded'}</dd></div>
                <div className="flex justify-between"><dt>Search Console verification</dt><dd>{yes(d.seo.googleVerification)}</dd></div>
                <div className="flex justify-between"><dt>Analytics</dt><dd>{yes(d.seo.analytics)}</dd></div>
                <div className="flex justify-between"><dt>Email (SMTP)</dt><dd>{yes(d.integrations.smtp)}</dd></div>
                <div className="flex justify-between"><dt>GitHub</dt><dd>{yes(d.integrations.github)}</dd></div>
              </dl>
              <section className="panel">
                <h2 className="mb-2 text-xl md:text-xl">Recent activity</h2>
                {d.activity.length ? <ul className="text-sm">{d.activity.map((a) => <li key={a.id} className="border-b border-slate-100 py-1">{a.user?.name ?? 'System'}: {a.action} <span className="text-slate-500">{a.detail} · {dateTime(a.createdAt)}</span></li>)}</ul> : <p className="text-sm">No activity to show.</p>}
              </section>
            </div>
          </div>
        )}
      </Load>
    </>
  );
}

interface Role { id: string; key: string; name: string; permissions: string[] }

export function Roles() {
  const user = useUser();
  const query = useGet<Role[]>('/admin/roles');
  const editable = user.role === 'Super Administrator';
  const save = useAction((r: Role) => api(`/admin/roles/${r.id}`, { method: 'PUT', body: { permissions: r.permissions } }), 'Role updated');
  return (
    <>
      <Heading title="Roles and permissions"><Link className="btn btn-outline btn-sm" to="/admin/users">Users</Link></Heading>
      <Load query={query}>
        {(roles) => (
          <Table head={['Permission', ...roles.map((r) => r.name)]} rows={PERMISSIONS.map((p) => ({
            key: p,
            cells: [p, ...roles.map((r) => (
              <input key={r.id} type="checkbox" aria-label={`${r.name}: ${p}`} checked={r.permissions.includes(p)} disabled={!editable || r.key === 'super_admin' || save.isPending}
                onChange={(e) => save.mutate({ ...r, permissions: e.target.checked ? [...r.permissions, p] : r.permissions.filter((x) => x !== p) })} />
            ))],
          }))} />
        )}
      </Load>
    </>
  );
}

interface Overview_ {
  configured: boolean; repository: string; branch: string; runningCommit?: string;
  commit?: { sha: string; url: string; message: string; author: string; date: string } | null;
  runs?: { id: number; name: string; title: string; status: string; branch: string; url: string; createdAt: string }[];
}
interface Deployment { id: string; status: string; branch: string; commitSha: string; commitMessage: string; runUrl: string; errorSummary: string; createdAt: string; finishedAt: string | null; triggeredBy: { name: string } | null }
interface Job { name: string; status: string; log: string; steps: { name: string; conclusion: string | null }[] }

function Logs({ runId, close }: { runId: number; close: () => void }) {
  const query = useGet<Job[]>(`/admin/github/runs/${runId}/logs`);
  return (
    <section className="panel mt-4">
      <div className="mb-2 flex justify-between"><h2 className="text-xl md:text-xl">Run {runId}</h2><button className="btn btn-outline btn-sm" onClick={close}>Close</button></div>
      <Load query={query}>
        {(jobs) => (
          <>{jobs.map((j) => (
            <details key={j.name} open={j.status === 'FAILED'} className="mb-2">
              <summary className="cursor-pointer font-semibold">{j.name} <Badge value={j.status} /></summary>
              <ul className="my-2 text-sm">{j.steps.map((s) => <li key={s.name}>{s.conclusion === 'failure' ? '✗' : s.conclusion === 'success' ? '✓' : '•'} {s.name}</li>)}</ul>
              <pre className="max-h-96 overflow-auto bg-navy-950 p-3 text-xs text-slate-100">{j.log}</pre>
            </details>
          ))}</>
        )}
      </Load>
    </section>
  );
}

export function Deployments() {
  const can = useCan();
  const overview = useGet<Overview_>('/admin/github/overview');
  const history = useGet<Deployment[]>('/admin/deployments');
  const config = useGet<FieldValues>('/admin/github/config');
  const [run, setRun] = useState<number | null>(null);
  const deploy = useAction(() => api('/admin/github/deploy', { method: 'POST', body: { confirm: 'DEPLOY' } }), 'Deployment requested. Refresh to follow its progress.');
  const save = useAction((v: FieldValues) => api('/admin/github/config', { method: 'PUT', body: v }), 'GitHub settings saved');
  const lastSuccess = history.data?.find((d) => d.status === 'SUCCESS');
  return (
    <>
      <Heading title="Deployments">
        <button className="btn btn-outline btn-sm" onClick={() => { void overview.refetch().then(() => history.refetch()); }}>Refresh</button>
        {can('deploy.trigger') && (
          <button className="btn btn-primary btn-sm" disabled={!overview.data?.configured || deploy.isPending}
            onClick={() => window.confirm(`Deploy the "${overview.data?.branch}" branch of ${overview.data?.repository} to PRODUCTION?`) && deploy.mutate()}>
            Deploy to production
          </button>
        )}
      </Heading>
      <Load query={overview}>
        {(o) => !o.configured ? <Empty>GitHub is not connected. Add a token for {o.repository} below.</Empty> : (
          <>
            <dl className="panel mb-4 grid gap-3 sm:grid-cols-2">
              <div><dt className="label">Repository and branch</dt><dd>{o.repository} · {o.branch}</dd></div>
              <div><dt className="label">Latest commit</dt><dd>{o.commit ? <><a className="link" href={o.commit.url} target="_blank" rel="noreferrer">{o.commit.sha.slice(0, 7)}</a> {o.commit.message} ({o.commit.author}, {dateTime(o.commit.date)})</> : 'No commits found'}</dd></div>
              <div><dt className="label">Running on this server</dt><dd>{o.runningCommit?.slice(0, 7) || 'Unknown'}</dd></div>
              <div><dt className="label">Last successful deployment</dt><dd>{lastSuccess ? `${lastSuccess.commitSha.slice(0, 7)} · ${dateTime(lastSuccess.finishedAt)}` : 'None recorded'}</dd></div>
            </dl>
            <h2 className="mb-2 text-xl md:text-xl">Recent workflow runs</h2>
            <Table head={['Workflow', 'Title', 'Branch', 'Status', 'Started', '']} rows={(o.runs ?? []).map((r) => ({
              key: String(r.id),
              cells: [r.name, r.title, r.branch, <Badge key="s" value={r.status} />, dateTime(r.createdAt), <span key="a" className="flex gap-3"><button className="link cursor-pointer" onClick={() => setRun(r.id)}>Logs</button><a className="link" href={r.url} target="_blank" rel="noreferrer">GitHub</a></span>],
            }))} />
            {run && <Logs key={run} runId={run} close={() => setRun(null)} />}
          </>
        )}
      </Load>
      <h2 className="mt-8 mb-2 text-xl md:text-xl">Deployment history</h2>
      <Load query={history}>
        {(rows) => <Table head={['Requested', 'Status', 'Commit', 'By', 'Finished', 'Detail']} rows={rows.map((d) => ({
          key: d.id,
          cells: [dateTime(d.createdAt), <Badge key="s" value={d.status} />, `${d.commitSha.slice(0, 7)} ${d.commitMessage}`, d.triggeredBy?.name ?? 'GitHub', dateTime(d.finishedAt), d.runUrl ? <a key="l" className="link" href={d.runUrl} target="_blank" rel="noreferrer">{d.errorSummary || 'View run'}</a> : 'Waiting for GitHub'],
        }))} />}
      </Load>
      {can('integrations.manage') && (
        <section className="panel mt-8">
          <h2 className="mb-4 text-xl md:text-xl">GitHub connection</h2>
          <Load query={config}>
            {(c) => <SchemaForm schema={githubSchema} values={c} onSubmit={(v) => save.mutateAsync(v)} fields={[
              { type: 'text', name: 'owner', label: 'Owner' }, { type: 'text', name: 'repo', label: 'Repository' },
              { type: 'text', name: 'branch', label: 'Production branch' }, { type: 'text', name: 'workflowFile', label: 'Deployment workflow file' },
              { type: 'password', name: 'token', label: c.hasToken ? 'Token (leave empty to keep)' : 'Fine-grained access token', hint: 'This repository only: Actions read and write, Contents read. Stored encrypted on the server.', wide: true },
            ]} />}
          </Load>
        </section>
      )}
    </>
  );
}

interface AuditPage { items: { id: string; action: string; entity: string; entityId: string; detail: string; ip: string | null; createdAt: string; user: { name: string } | null }[]; total: number; page: number; pageSize: number }

export function AuditLog() {
  const [page, setPage] = useState(1);
  const query = useGet<AuditPage>(`/admin/audit?page=${page}`);
  return (
    <>
      <Heading title="Audit log" />
      <Load query={query}>
        {(d) => (
          <>
            <Table head={['When', 'Who', 'Action', 'Record', 'Detail', 'IP']} rows={d.items.map((a) => ({ key: a.id, cells: [dateTime(a.createdAt), a.user?.name ?? '—', a.action, a.entity, a.detail, a.ip] }))} />
            <div className="mt-4 flex gap-3">
              <button className="btn btn-outline btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Newer</button>
              <button className="btn btn-outline btn-sm" disabled={page * d.pageSize >= d.total} onClick={() => setPage(page + 1)}>Older</button>
            </div>
          </>
        )}
      </Load>
    </>
  );
}
