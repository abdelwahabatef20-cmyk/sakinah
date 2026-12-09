import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';

import { useLocale } from '@/i18n/LocaleProvider';
import { useAuth } from '@/providers/AuthProvider';
import { cn } from '@/lib/cn';
import { Button } from '@/components/ui/Button';
import { Eyebrow } from '@/components/ui/Card';
import { LoadingState } from '@/components/ui/StateMessage';

const TABS = [
  { to: '/admin', key: 'admin.tabQueue', title: 'admin.heading.queue', lead: 'admin.lead.queue', permission: 'content:review', end: true },
  { to: '/admin/authoring', key: 'admin.tabAuthoring', title: 'admin.heading.authoring', lead: 'admin.lead.authoring', permission: 'content:publish' },
  { to: '/admin/licences', key: 'admin.tabLicences', title: 'admin.heading.licences', lead: 'admin.lead.licences', permission: 'licence:read' },
  { to: '/admin/competitions', key: 'admin.tabCompetitions', title: 'admin.heading.competitions', lead: 'admin.lead.competitions', permission: 'competition:manage' },
  { to: '/admin/users', key: 'admin.tabUsers', title: 'admin.heading.users', lead: 'admin.lead.users', permission: 'user:read' },
  { to: '/admin/audit', key: 'admin.tabAudit', title: 'admin.heading.audit', lead: 'admin.lead.audit', permission: 'audit:read' },
];

/** The tab whose page is open, so the heading describes the screen under it. */
function activeTab(tabs, pathname) {
  const match = [...tabs]
    .sort((a, b) => b.to.length - a.to.length)
    .find((tab) => (tab.end ? pathname === tab.to : pathname === tab.to || pathname.startsWith(tab.to + '/')));
  return match ?? tabs[0];
}

/**
 * The admin area.
 *
 * The API enforces every permission; this only decides what to show, so a
 * reader who is not allowed here is told why instead of meeting empty screens.
 */
export default function AdminLayout() {
  const { t } = useLocale();
  const { user, ready, can, configured } = useAuth();
  const { pathname } = useLocation();

  if (!configured) {
    return (
      <div className="container-page py-16">
        <p className="mx-auto max-w-xl rounded-lg border border-line bg-surface px-4 py-6 text-center text-[0.9rem] text-ink-2">
          {t('auth.notConnected')}
        </p>
      </div>
    );
  }

  if (!ready) return <div className="container-page py-16"><LoadingState rows={4} /></div>;

  if (!user) {
    return (
      <div className="container-page py-16 text-center">
        <h1 className="font-display text-2xl text-ink">{t('admin.signInTitle')}</h1>
        <p className="mx-auto mt-3 max-w-md text-[0.9rem] leading-relaxed text-ink-2">{t('admin.signInBody')}</p>
        <Link to="/signin?next=/admin" className="mt-6 inline-block">
          <Button variant="primary" size="md">{t('auth.signIn')}</Button>
        </Link>
      </div>
    );
  }

  const tabs = TABS.filter((tab) => can(tab.permission));
  if (tabs.length === 0) {
    return (
      <div className="container-page py-16 text-center">
        <h1 className="font-display text-2xl text-ink">{t('admin.noAccessTitle')}</h1>
        <p className="mx-auto mt-3 max-w-md text-[0.9rem] leading-relaxed text-ink-2">{t('admin.noAccessBody')}</p>
        <p className="mt-3 text-[0.75rem] text-ink-3">{user.email}</p>
      </div>
    );
  }

  const current = activeTab(tabs, pathname);

  return (
    <div className="container-page py-10 md:py-14">
      <header>
        <Eyebrow>{t('admin.eyebrow')}</Eyebrow>
        <h1 className="mt-3 font-display text-3xl text-ink md:text-4xl">{t(current.title)}</h1>
        <p className="mt-3 max-w-2xl text-[0.9rem] leading-relaxed text-ink-2">{t(current.lead)}</p>
      </header>

      <nav className="mt-8 flex flex-wrap gap-1 border-b border-line" aria-label={t('admin.eyebrow')}>
        {tabs.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            end={tab.end}
            className={({ isActive }) =>
              cn(
                'relative -mb-px rounded-t-lg px-4 py-2.5 text-[0.85rem] transition-colors',
                isActive ? 'border-b-2 border-gold text-gold' : 'text-ink-2 hover:text-ink',
              )
            }
          >
            {t(tab.key)}
          </NavLink>
        ))}
      </nav>

      <div className="mt-8">
        <Outlet />
      </div>
    </div>
  );
}
