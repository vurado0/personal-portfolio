// Floating header bar (Kaffee-Konstellation design): name, the main sections as mono chips, and
// icon buttons for search, language, theme, edit and a menu with every page. All buttons get the
// magnetic hover from src/lib/magnetic.ts through `data-magnetic`.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { buildNav } from '../config/navigation';
import { isEnabled } from '../config/site';
import { LOCALES, localizedPath, preloadLocale, setLocale, useLocale, useT } from '../i18n';
import { adminHint, logOut } from '../lib/auth';
import { useContent } from '../lib/content';
import { setEditMode, useEdit, useEditModeOn } from '../lib/edit';
import { loginPrefetchProps } from '../lib/prefetch';
import { useTheme } from '../lib/theme';
import { CheckIcon, EditIcon, MoonIcon, SearchIcon, SunIcon } from './icons';
import { openSearch, preloadSearch } from './Search';

/** The sections shown as chips in the bar on wide screens; the menu always lists every page. */
const CHIPS = ['projects', 'knowhow', 'blog', 'about'];

/** A button that opens a small panel below it; closes on outside click, Escape and navigation. */
function Dropdown({ label, button, children, panelLabel }: { label: string; button: ReactNode; children: (close: () => void) => ReactNode; panelLabel: string }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);
  return (
    <div ref={root} className="relative">
      <button type="button" className="icon-btn" data-magnetic="14" aria-label={label} title={label} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {button}
      </button>
      {open ? (
        <div className="menu-enter dropdown" role="group" aria-label={panelLabel}>
          {children(() => setOpen(false))}
        </div>
      ) : null}
    </div>
  );
}

export function SiteHeader() {
  const t = useT();
  const locale = useLocale();
  const { pathname, search, hash } = useLocation();
  const { content } = useContent();
  const { theme, toggle } = useTheme();
  const edit = useEdit();
  const editing = useEditModeOn();
  const [isAdmin, setIsAdmin] = useState(false);
  // Read after mount so prerendered HTML and hydration match.
  useEffect(() => setIsAdmin(adminHint()), [pathname, editing]);

  const items = buildNav(content.navigation).filter((i) => i.enabled && isEnabled(i.id));
  const chips = items.filter((i) => CHIPS.includes(i.id));
  const current = LOCALES.find((l) => l.id === locale) ?? LOCALES[0];

  return (
    <header className="site-header">
      <nav aria-label="Main" className="site-bar">
        <Link to="/" className="flex min-w-0 items-center gap-2.5 no-underline hover:no-underline" aria-label={`${content.profile.name} — home`}>
          <img src="/favicon.svg" alt="" width={32} height={32} className="h-8 w-8 flex-none rounded-[10px]" />
          <span className="truncate font-display text-[22px] leading-none tracking-[-0.02em] text-fg">{content.profile.name}</span>
        </Link>

        <div className="flex items-center gap-2 sm:gap-2.5">
          <div className="hidden items-center gap-2 lg:flex">
            {chips.map((i) => (
              <NavLink key={i.id} to={i.path} className={({ isActive }) => `nav-chip ${isActive ? 'nav-chip-active' : ''}`} data-magnetic="14">
                {i.label.split(' / ')[0]}
              </NavLink>
            ))}
          </div>

          <button type="button" className="icon-btn" data-magnetic="14" aria-label={t('search.open')} title={t('search.open')} aria-keyshortcuts="Meta+K Control+K /" onClick={openSearch} onPointerEnter={preloadSearch} onFocus={preloadSearch}>
            <SearchIcon />
          </button>

          <div className="hidden sm:block">
            <Dropdown label={`${current.short}: ${t('lang.title')} (${current.label})`} panelLabel={t('lang.button')} button={<span className="font-mono text-xs font-medium">{current.short}</span>}>
              {(close) =>
                LOCALES.map((l) => (
                  <a
                    key={l.id}
                    href={localizedPath(pathname, l.id) + search + hash}
                    hrefLang={l.id}
                    lang={l.id}
                    aria-current={l.id === locale ? 'true' : undefined}
                    className="dropdown-item"
                    onPointerEnter={() => preloadLocale(l.id)}
                    onFocus={() => preloadLocale(l.id)}
                    onClick={(e) => {
                      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                      e.preventDefault();
                      setLocale(l.id);
                      close();
                    }}
                  >
                    <span>{l.label}</span>
                    <span className="font-mono text-[11px] text-muted">{l.id === locale ? '✓' : l.short}</span>
                  </a>
                ))
              }
            </Dropdown>
          </div>

          <button type="button" className="icon-btn hidden sm:grid" data-magnetic="14" aria-label={t('theme.toggle')} title={t('theme.toggle')} onClick={toggle}>
            {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
          </button>

          {isAdmin && !pathname.startsWith('/admin') ? (
            <button
              type="button"
              className={`icon-btn ${editing ? 'icon-btn-on' : ''}`}
              data-magnetic="14"
              aria-label={editing ? t('header.done') : t('header.edit')}
              title={editing ? t('header.done') : t('header.editTitle')}
              onClick={() => setEditMode(!editing)}
            >
              {editing ? <CheckIcon /> : <EditIcon />}
            </button>
          ) : null}

          <Dropdown
            label={t('nav.menu')}
            panelLabel={t('nav.menu')}
            button={
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <path d="M5 8h14M5 16h14" />
              </svg>
            }
          >
            {(close) => (
              <>
                {items.map((i) => (
                  <NavLink key={i.id} to={i.path} end={i.path === '/'} className={({ isActive }) => `dropdown-item ${isActive ? 'text-accent' : ''}`} onClick={close}>
                    <span>{i.label}</span>
                    <span aria-hidden="true" className="font-mono text-[11px] text-muted">
                      {i.icon}
                    </span>
                  </NavLink>
                ))}
                <div className="dropdown-sep" role="separator" />
                {/* Phones: language and theme live here (no room in the bar). */}
                <div className="flex gap-1 px-1 sm:hidden">
                  {LOCALES.map((l) => (
                    <a
                      key={l.id}
                      href={localizedPath(pathname, l.id) + search + hash}
                      hrefLang={l.id}
                      lang={l.id}
                      aria-current={l.id === locale ? 'true' : undefined}
                      aria-label={l.label}
                      className={`dropdown-item flex-1 justify-center font-mono text-xs ${l.id === locale ? 'text-accent' : ''}`}
                      onClick={(e) => {
                        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                        e.preventDefault();
                        setLocale(l.id);
                        close();
                      }}
                    >
                      {l.short}
                    </a>
                  ))}
                </div>
                <button type="button" className="dropdown-item sm:hidden" onClick={toggle}>
                  <span>{t(theme === 'dark' ? 'nav.lightMode' : 'nav.darkMode')}</span>
                  {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
                </button>
                {isAdmin ? (
                  <>
                    <Link to="/admin" className="dropdown-item" onClick={close}>
                      {t('nav.admin')}
                    </Link>
                    {edit ? (
                      <button type="button" className="dropdown-item" onClick={() => (close(), edit.open({ kind: 'nav' }))}>
                        {t('nav.editMenu')}
                      </button>
                    ) : null}
                    <button type="button" className="dropdown-item" onClick={() => (close(), void logOut())}>
                      {t('header.logout')}
                    </button>
                  </>
                ) : (
                  <Link to={`/login?next=${encodeURIComponent(pathname)}&edit=1`} rel="nofollow" className="dropdown-item" onClick={close} {...loginPrefetchProps}>
                    {t('header.signIn')}
                  </Link>
                )}
              </>
            )}
          </Dropdown>
        </div>
      </nav>
    </header>
  );
}
