import type { SessionUser } from '@eg/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Menu } from 'lucide-react';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { NavLink, Route, Routes, useLocation } from 'react-router';
import { api, setCsrfToken } from '../lib/api';
import { Account, Forgot, Login, Reset } from './auth';
import { Enquiries, EnquiryDetail } from './enquiries';
import { ResourceEdit, ResourceList, resources } from './resources';
import { Redirects, SeoMonitoring, SeoPages } from './seo';
import { MediaLibrary, Menus, Settings, Translations } from './settings';
import { AuditLog, Deployments, Overview, Roles } from './system';
import { Empty, ToastContext, UserContext } from './ui';

const nav: [group: string, items: [path: string, label: string, permission: string][]][] = [
  ['', [['', 'Overview', 'dashboard.view'], ['enquiries', 'Enquiries', 'enquiries.manage']]],
  ['Content', [['pages', 'Pages', 'content.manage'], ['divisions', 'Divisions and services', 'content.manage'], ['products', 'Products', 'content.manage'], ['categories', 'Product categories', 'content.manage'], ['articles', 'Articles', 'content.manage'], ['blog-categories', 'Blog categories', 'content.manage'], ['media', 'Media', 'media.manage'], ['menus', 'Menus', 'content.manage'], ['translations', 'Translations', 'content.manage']]],
  ['SEO', [['seo', 'Page metadata', 'seo.manage'], ['seo-monitoring', 'Monitoring', 'seo.manage'], ['redirects', 'Redirects', 'seo.manage']]],
  ['System', [['settings', 'Settings', 'settings.manage|content.manage|seo.manage'], ['users', 'Users', 'users.manage'], ['roles', 'Roles', 'users.manage'], ['deployments', 'Deployments', 'deploy.view'], ['audit', 'Audit log', 'audit.view']]],
];

function Shell({ user }: { user: SessionUser }) {
  const client = useQueryClient();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);
  const can = (p: string) => p.split('|').some((x) => user.permissions.includes(x));
  const guard = (permission: string, element: ReactNode) => (can(permission) ? element : <Empty>You do not have access to this area.</Empty>);
  const logout = async () => {
    await api('/auth/logout', { method: 'POST' });
    client.removeQueries({ queryKey: ['admin'] });
    await client.invalidateQueries({ queryKey: ['me'] });
  };
  const elements: Record<string, ReactNode> = {
    '': <Overview />, enquiries: <Enquiries />, media: <MediaLibrary can={can} />, menus: <Menus />, translations: <Translations />,
    seo: <SeoPages />, 'seo-monitoring': <SeoMonitoring />, redirects: <Redirects />, settings: <Settings can={can} />,
    roles: <Roles />, deployments: <Deployments />, audit: <AuditLog />,
  };
  return (
    <div className="min-h-screen bg-slate-100 text-base lg:grid lg:grid-cols-[15rem_1fr]">
      <aside className="bg-navy-950 text-slate-200 lg:min-h-screen">
        <div className="flex items-center justify-between p-4">
          <span className="font-serif text-lg font-bold text-white">EG Agri Admin</span>
          <button className="lg:hidden" aria-expanded={open} aria-label="Menu" onClick={() => setOpen(!open)}><Menu aria-hidden /></button>
        </div>
        <nav aria-label="Administration" className={`${open ? 'block' : 'hidden'} px-2 pb-4 lg:block`}>
          {nav.map(([group, items]) => {
            const shown = items.filter(([, , p]) => can(p));
            return shown.length === 0 ? null : (
              <div key={group} className="mb-3">
                {group && <p className="px-3 py-1 text-xs font-semibold tracking-widest text-gold-500 uppercase">{group}</p>}
                {shown.map(([path, label]) => (
                  <NavLink key={path} end={!path} to={`/admin/${path}`} className={({ isActive }) => `block rounded-sm px-3 py-1.5 text-sm ${isActive ? 'bg-white/15 font-semibold text-white' : 'hover:bg-white/10'}`}>{label}</NavLink>
                ))}
              </div>
            );
          })}
        </nav>
      </aside>
      <div className="min-w-0">
        <header className="flex flex-wrap items-center justify-end gap-4 border-b border-slate-200 bg-white px-5 py-3 text-sm">
          <span>{user.name} · {user.role}</span>
          <NavLink className="link" to="/admin/account">My account</NavLink>
          <a className="link" href="/" target="_blank" rel="noreferrer">View site</a>
          <button className="btn btn-outline btn-sm" onClick={() => void logout()}>Sign out</button>
        </header>
        <main className="p-5 md:p-8">
          <Routes>
            {nav.flatMap(([, items]) => items).map(([path, , permission]) =>
              elements[path] ? <Route key={path} path={path} element={guard(permission, elements[path])} /> : null,
            )}
            <Route path="account" element={<Account />} />
            <Route path="enquiries/:recordId" element={guard('enquiries.manage', <EnquiryDetail />)} />
            {Object.keys(resources).map((id) => {
              const permission = id === 'users' ? 'users.manage' : 'content.manage';
              return [
                <Route key={id} path={id} element={guard(permission, <ResourceList key={id} id={id} />)} />,
                <Route key={`${id}-edit`} path={`${id}/:recordId`} element={guard(permission, <ResourceEdit key={id} id={id} />)} />,
              ];
            })}
            <Route path="*" element={<Empty>Page not found.</Empty>} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

export default function AdminApp() {
  const [toast, setToast] = useState<{ message: string; isError: boolean; id: number } | null>(null);
  const notify = useCallback((message: string, isError = false) => setToast({ message, isError, id: Date.now() }), []);
  const me = useQuery({
    queryKey: ['me'],
    queryFn: async () => {
      const { user } = await api<{ user: SessionUser | null }>('/auth/me');
      setCsrfToken(user?.csrfToken ?? '');
      return user;
    },
  });
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), toast.isError ? 9000 : 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <ToastContext.Provider value={notify}>
      {me.isPending ? (
        <p className="p-8" role="status">Loading…</p>
      ) : me.isError ? (
        <div className="p-8" role="alert"><p className="error mb-3">The server could not be reached.</p><button className="btn btn-outline" onClick={() => void me.refetch()}>Try again</button></div>
      ) : me.data ? (
        <UserContext.Provider value={me.data}><Shell user={me.data} /></UserContext.Provider>
      ) : (
        <Routes>
          <Route path="forgot" element={<Forgot />} />
          <Route path="reset" element={<Reset />} />
          <Route path="*" element={<Login />} />
        </Routes>
      )}
      <div aria-live="polite" className="fixed right-4 bottom-4 z-50 max-w-sm">
        {toast && <p key={toast.id} className={`rounded-sm px-4 py-3 text-sm font-semibold text-white shadow-lg ${toast.isError ? 'bg-red-800' : 'bg-green-800'}`}>{toast.message}</p>}
      </div>
    </ToastContext.Provider>
  );
}
