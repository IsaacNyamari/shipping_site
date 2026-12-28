import { ENQUIRY_STATUSES, ENQUIRY_TYPES } from '@eg/shared';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { api } from '../lib/api';
import { Badge, dateTime, Heading, Load, Table, useAction, useGet } from './ui';

interface Enquiry {
  id: string; reference: string; name: string; company: string; email: string; phone: string; country: string;
  type: string; subject: string; message: string; status: string; locale: string; sourcePath: string;
  assignedToId: string | null; assignedTo?: { name: string } | null; createdAt: string; notifiedAt: string | null;
  notes?: { id: string; body: string; createdAt: string; author: { name: string } }[];
}

export function Enquiries() {
  const [filter, setFilter] = useState({ q: '', status: '', type: '', page: 1 });
  const query = new URLSearchParams(Object.entries(filter).map(([k, v]) => [k, String(v)])).toString();
  const list = useGet<{ items: Enquiry[]; total: number; page: number; pageSize: number }>(`/admin/enquiries?${query}`);
  const select = (key: 'status' | 'type', label: string, options: readonly string[]) => (
    <label><span className="label">{label}</span>
      <select className="field" value={filter[key]} onChange={(e) => setFilter({ ...filter, [key]: e.target.value, page: 1 })}>
        <option value="">All</option>
        {options.map((o) => <option key={o} value={o}>{o.replace(/_/g, ' ')}</option>)}
      </select>
    </label>
  );
  return (
    <>
      <Heading title="Enquiries">
        <a className="btn btn-outline btn-sm" href={`/api/admin/enquiries/export.csv?${query}`}>Export CSV</a>
      </Heading>
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <label><span className="label">Search</span><input className="field" type="search" value={filter.q} onChange={(e) => setFilter({ ...filter, q: e.target.value, page: 1 })} /></label>
        {select('status', 'Status', ENQUIRY_STATUSES)}
        {select('type', 'Type', ENQUIRY_TYPES)}
      </div>
      <Load query={list}>
        {(data) => {
          const pages = Math.max(1, Math.ceil(data.total / data.pageSize));
          return (
            <>
              <Table head={['Reference', 'Received', 'From', 'Type', 'Status', 'Assigned', '']} rows={data.items.map((e) => ({
                key: e.id,
                cells: [e.reference, dateTime(e.createdAt), `${e.name}${e.company ? `, ${e.company}` : ''}`, e.type, <Badge key="s" value={e.status} />, e.assignedTo?.name ?? '—', <Link key="o" className="link" to={`/admin/enquiries/${e.id}`}>Open</Link>],
              }))} />
              <div className="mt-4 flex items-center gap-3 text-sm">
                <button className="btn btn-outline btn-sm" disabled={data.page <= 1} onClick={() => setFilter({ ...filter, page: data.page - 1 })}>Previous</button>
                <span>Page {data.page} of {pages} · {data.total} enquiries</span>
                <button className="btn btn-outline btn-sm" disabled={data.page >= pages} onClick={() => setFilter({ ...filter, page: data.page + 1 })}>Next</button>
              </div>
            </>
          );
        }}
      </Load>
    </>
  );
}

export function EnquiryDetail() {
  const { recordId } = useParams();
  const navigate = useNavigate();
  const [note, setNote] = useState('');
  const query = useGet<Enquiry>(`/admin/enquiries/${recordId}`);
  const assignees = useGet<{ id: string; name: string }[]>('/admin/enquiries/assignees');
  const update = useAction((v: { status: string; assignedToId: string | null }) => api(`/admin/enquiries/${recordId}`, { method: 'PUT', body: v }), 'Enquiry updated');
  const addNote = useAction(() => api(`/admin/enquiries/${recordId}/notes`, { method: 'POST', body: { body: note } }), 'Note added', () => setNote(''));
  const remove = useAction(() => api(`/admin/enquiries/${recordId}`, { method: 'DELETE' }), 'Enquiry deleted', () => void navigate('/admin/enquiries'));
  return (
    <Load query={query}>
      {(e) => (
        <>
          <Heading title={`Enquiry ${e.reference}`}><Link className="btn btn-outline btn-sm" to="/admin/enquiries">Back</Link></Heading>
          <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
            <div className="space-y-6">
              <dl className="panel grid gap-x-6 gap-y-2 sm:grid-cols-2">
                {([['Name', e.name], ['Company', e.company], ['Email', <a key="m" className="link" href={`mailto:${e.email}`}>{e.email}</a>], ['Phone', e.phone], ['Country', e.country], ['Type', e.type], ['Product or service', e.subject], ['Language', e.locale], ['Sent from', e.sourcePath], ['Received', dateTime(e.createdAt)], ['Email notification', e.notifiedAt ? dateTime(e.notifiedAt) : 'Not sent']] as const).map(([k, v]) => (
                  <div key={k}><dt className="text-sm font-semibold text-slate-600">{k}</dt><dd className="break-words">{v || '—'}</dd></div>
                ))}
                <div className="sm:col-span-2"><dt className="text-sm font-semibold text-slate-600">Message</dt><dd className="whitespace-pre-wrap">{e.message}</dd></div>
              </dl>
              <section className="panel">
                <h2 className="mb-3 text-xl md:text-xl">Internal notes</h2>
                {e.notes?.map((n) => <div key={n.id} className="mb-3 border-b border-slate-200 pb-2"><p className="whitespace-pre-wrap">{n.body}</p><p className="text-xs text-slate-600">{n.author.name} · {dateTime(n.createdAt)}</p></div>)}
                <label className="block"><span className="label">New note</span><textarea className="field" rows={3} value={note} onChange={(ev) => setNote(ev.target.value)} /></label>
                <button className="btn btn-primary btn-sm mt-2" disabled={!note.trim() || addNote.isPending} onClick={() => addNote.mutate()}>Add note</button>
              </section>
            </div>
            <aside className="panel space-y-4 self-start">
              <label className="block"><span className="label">Status</span>
                <select className="field" value={e.status} onChange={(ev) => update.mutate({ status: ev.target.value, assignedToId: e.assignedToId })}>
                  {ENQUIRY_STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
                </select>
              </label>
              <label className="block"><span className="label">Assigned to</span>
                <select className="field" value={e.assignedToId ?? ''} onChange={(ev) => update.mutate({ status: e.status, assignedToId: ev.target.value || null })}>
                  <option value="">Unassigned</option>
                  {assignees.data?.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                </select>
              </label>
              <button className="btn btn-danger btn-sm" onClick={() => window.confirm('Delete this enquiry?') && remove.mutate()}>Delete enquiry</button>
            </aside>
          </div>
        </>
      )}
    </Load>
  );
}
