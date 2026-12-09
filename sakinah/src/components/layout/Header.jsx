import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useLocale } from '@/i18n/LocaleProvider';
import { useTheme } from '@/providers/ThemeProvider';
import { useAuth } from '@/providers/AuthProvider';
import { cn } from '@/lib/cn';
import { Button, IconButton, buttonClass } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { BellIcon, MenuIcon, MoonIcon, SearchIcon, SunIcon } from '@/components/icons';
import { api, isApiConfigured } from '@/lib/api';
import { useAsync } from '@/hooks/useAsync';
/** Primary navigation. Items with `soon` open the "in development" dialog. */
const NAV = [
    { to: '/', key: 'nav.home' },
    { to: '/quran', key: 'nav.quran' },
    { to: '/listen', key: 'nav.listen' },
    { to: '/hadith', key: 'nav.hadith' },
    { to: '/tafsir', key: 'nav.tafsir' },
    { to: '/azkar', key: 'nav.azkar' },
    { to: '/gallery', key: 'nav.gallery' },
    { to: '/favourites', key: 'nav.favourites' },
    { to: '/competitions', key: 'nav.competitions' },
];
const SOON = [];
function BrandMark({ size = 34 }) {
    return (<svg width={size} height={size} viewBox="0 0 44 44" aria-hidden="true" className="shrink-0">
      <rect width="44" height="44" rx="11" className="fill-brand"/>
      <g fill="none" stroke="currentColor" strokeWidth="1.2" className="text-gold-2">
        <rect x="11.5" y="11.5" width="21" height="21" rx="1.5"/>
        <rect x="11.5" y="11.5" width="21" height="21" rx="1.5" transform="rotate(45 22 22)"/>
      </g>
      <circle cx="22" cy="22" r="3" className="fill-gold-2"/>
    </svg>);
}
function LanguageSwitch() {
    const { lang, setLang, t } = useLocale();
    return (<div role="group" aria-label={t('lang.switch')} className="flex items-center rounded-full border border-line bg-surface p-0.5">
      {['ar', 'en'].map((code) => (<button key={code} type="button" onClick={() => setLang(code)} aria-pressed={lang === code} className={cn('rounded-full px-2.5 py-1 text-[0.72rem] font-semibold transition-colors duration-200', lang === code
                ? 'bg-brand text-brand-ink'
                : 'text-ink-3 hover:text-ink')}>
          {code === 'ar' ? 'ع' : 'EN'}
        </button>))}
    </div>);
}
function ThemeSwitch() {
    const { theme, toggleTheme } = useTheme();
    const { t } = useLocale();
    return (<IconButton label={t('theme.toggle')} onClick={toggleTheme} className="h-9 w-9" aria-pressed={theme === 'dark'}>
      {theme === 'dark' ? <SunIcon size={17}/> : <MoonIcon size={17}/>}
    </IconButton>);
}
export function Header() {
    const { t, lang } = useLocale();
    const { user, signOut, can } = useAuth();
    // The bell reads the reader's own unread count once per page; it is the
    // only place the header touches the server.
    const inbox = useAsync(
        () => (user && isApiConfigured() ? api.notifications() : Promise.resolve(null)),
        [user?.id],
    );
    const unread = inbox.data?.unread ?? 0;
    const [menuOpen, setMenuOpen] = useState(false);
    const [soonOpen, setSoonOpen] = useState(false);
    const location = useLocation();
    useEffect(() => {
        setMenuOpen(false);
    }, [location.pathname]);
    // Nothing is underneath the bar at the top of a page, so it can stay
    // frosted there; from the first scroll it becomes opaque.
    const [scrolled, setScrolled] = useState(false);
    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 4);
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => window.removeEventListener('scroll', onScroll);
    }, []);
    return (<>
      <header data-scrolled={scrolled} className={cn('sticky top-0 z-40 border-b border-line transition-colors duration-200', scrolled ? 'glass-solid' : 'glass')}>
        <div className="container-page flex h-16 items-center gap-3 md:h-20 md:gap-6">
          <Link to="/" className="group flex items-center gap-2.5" aria-label={t('brand.name')}>
            <BrandMark />
            <span className="flex flex-col leading-none">
              <span className="font-display text-[1.35rem] text-ink transition-colors group-hover:text-gold">
                {lang === 'ar' ? 'سَكِينَة' : 'Sakinah'}
              </span>
              <span data-latin className="mt-1 text-[0.55rem] font-medium uppercase tracking-[0.3em] text-ink-3">
                {lang === 'ar' ? 'SAKINAH' : 'سَكِينَة'}
              </span>
            </span>
          </Link>

          <nav className="ms-4 hidden items-center gap-0.5 lg:flex" aria-label={t('nav.menu')}>
            {NAV.map((item) => (<NavLink key={item.to} to={item.to} end={item.to === '/'} className={({ isActive }) => cn('relative whitespace-nowrap rounded-full px-3.5 py-2 text-[0.86rem] transition-colors duration-200', isActive
                ? 'text-gold'
                : 'text-ink-2 hover:bg-surface-2 hover:text-ink')}>
                {({ isActive }) => (<>
                    {t(item.key)}
                    {isActive ? (<span className="absolute inset-x-3.5 -bottom-0.5 h-px bg-gold/70"/>) : null}
                  </>)}
              </NavLink>))}
            {can('content:review') ? (<NavLink to="/admin" className={({ isActive }) => cn('rounded-full px-3 py-2 text-[0.82rem] transition-colors', isActive ? 'text-gold' : 'text-ink-2 hover:bg-surface-2 hover:text-ink')}>
                {t('nav.admin')}
              </NavLink>) : null}
            {SOON.map((item) => (<button key={item.key} type="button" onClick={() => setSoonOpen(true)} className="rounded-full px-3 py-2 text-[0.82rem] text-ink-3 transition-colors hover:text-ink-2">
                {t(item.key)}
                <span className="ms-1 align-middle text-[0.55rem] uppercase tracking-wider text-gold/70">
                  {t('common.soon')}
                </span>
              </button>))}
          </nav>

          <div className="ms-auto flex items-center gap-2">
            <Link to="/search" className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line text-ink-2 transition-colors hover:border-line-strong hover:text-ink" aria-label={t('nav.search')} title={t('nav.search')}>
              <SearchIcon size={17}/>
            </Link>
            <LanguageSwitch />
            <ThemeSwitch />
            {/* Wrapped, not given `hidden`: the Button base class sets
                display, so a `hidden` utility on the button itself loses. */}
            <span className="hidden items-center gap-2 sm:inline-flex">
              {user ? (<>
                  <Link to="/notifications" className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-line text-ink-2 transition-colors hover:border-line-strong hover:text-ink" aria-label={t('notifications.bell')} title={t('notifications.bell')}>
                    <BellIcon size={17}/>
                    {unread > 0 ? (
                      <span className="absolute -top-1 -end-1 min-w-4 rounded-full bg-gold px-1 text-center text-[0.6rem] font-semibold leading-4 text-brand-ink">
                        {unread > 9 ? '9+' : unread}
                      </span>
                    ) : null}
                  </Link>
                  <Link to="/account" className="max-w-[9rem] truncate text-[0.8rem] text-ink-2 hover:text-gold">{user.fullName}</Link>
                  <Button variant="secondary" size="sm" onClick={signOut}>
                    {t('auth.signOut')}
                  </Button>
                </>) : (<Link to="/signin" className={buttonClass('primary', 'sm')}>
                  {t('nav.account')}
                </Link>)}
            </span>
            <IconButton label={t('nav.menu')} className="h-9 w-9 lg:hidden" onClick={() => setMenuOpen(true)}>
              <MenuIcon size={18}/>
            </IconButton>
          </div>
        </div>
      </header>

      <Modal open={menuOpen} onClose={() => setMenuOpen(false)} title={t('nav.menu')}>
        <nav className="flex flex-col gap-1">
          {NAV.map((item) => (<NavLink key={item.to} to={item.to} end={item.to === '/'} className={({ isActive }) => cn('rounded-lg px-4 py-3 text-[0.95rem] transition-colors', isActive ? 'bg-gold-soft text-gold' : 'text-ink-2 hover:bg-surface-2')}>
              {t(item.key)}
            </NavLink>))}
          {SOON.map((item) => (<button key={item.key} type="button" onClick={() => {
                setMenuOpen(false);
                setSoonOpen(true);
            }} className="flex items-center justify-between rounded-lg px-4 py-3 text-start text-[0.95rem] text-ink-3 hover:bg-surface-2">
              {t(item.key)}
              <span className="text-[0.6rem] uppercase tracking-wider text-gold/80">
                {t('common.soon')}
              </span>
            </button>))}
        </nav>
        <Link to="/search" onClick={() => setMenuOpen(false)} className="flex items-center gap-2 rounded-lg px-4 py-3 text-start text-[0.95rem] text-ink-2 hover:bg-surface-2">
          <SearchIcon size={17}/>
          {t('nav.search')}
        </Link>
        {user ? (<>
            <Link to="/notifications" onClick={() => setMenuOpen(false)} className="flex items-center justify-between rounded-lg px-4 py-3 text-start text-[0.95rem] text-ink-2 hover:bg-surface-2">
              {t('nav.notifications')}
              {unread > 0 ? <span className="rounded-full bg-gold px-2 text-[0.7rem] font-semibold text-brand-ink">{unread}</span> : null}
            </Link>
            <Link to="/account" onClick={() => setMenuOpen(false)} className="rounded-lg px-4 py-3 text-start text-[0.95rem] text-ink-2 hover:bg-surface-2">
              {t('nav.account')}
            </Link>
            <button type="button" onClick={() => {
                setMenuOpen(false);
                signOut();
            }} className="rounded-lg px-4 py-3 text-start text-[0.95rem] text-ink-2 hover:bg-surface-2">
            {t('auth.signOut')}
          </button></>) : (<Link to="/signin" onClick={() => setMenuOpen(false)} className="rounded-lg px-4 py-3 text-[0.95rem] text-ink-2 hover:bg-surface-2">
            {t('nav.account')}
          </Link>)}
        <Link to="/quran" className={buttonClass('primary', 'md', 'mt-5 w-full')} onClick={() => setMenuOpen(false)}>
          {t('home.cta.read')}
        </Link>
      </Modal>

      <Modal open={soonOpen} onClose={() => setSoonOpen(false)} title={t('common.comingSoonTitle')} size="sm">
        <p className="text-[0.95rem] leading-relaxed text-ink-2">{t('common.comingSoonBody')}</p>
        <Link to="/quran" onClick={() => setSoonOpen(false)} className={buttonClass('secondary', 'md', 'mt-6 w-full')}>
          {t('home.cta.read')}
        </Link>
      </Modal>
    </>);
}
