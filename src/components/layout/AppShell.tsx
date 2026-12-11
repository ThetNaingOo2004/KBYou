import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Award,
  Bell,
  CalendarCheck,
  Compass,
  Home,
  LogIn,
  LogOut,
  Moon,
  Plus,
  Search,
  Settings,
  ShieldAlert,
  Sun,
  User as UserIcon,
  Users,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { useNotifications } from '../../hooks/useNotifications';
import { tr } from '../../utils/i18n';
import { ProfileAvatar } from '../profile/ProfileAvatar';
import { WinterAtmosphere } from '../visual/WinterAtmosphere';

interface AppShellProps {
  children: ReactNode;
  searchQuery?: string;
  onSearchChange?: (value: string) => void;
}

export function AppShell({
  children,
  searchQuery,
  onSearchChange,
}: AppShellProps) {
  const { user, profile, isVerifiedOrganizer, isModerator, organizer, signOut } = useAuth();
  const { theme, toggleTheme, lang, setLang } = useTheme();
  const { unreadCount } = useNotifications();
  const navigate = useNavigate();

  const [localSearch, setLocalSearch] = useState(searchQuery ?? '');
  const [menuOpen, setMenuOpen] = useState(false);

  const navItems = [
    { to: '/', label: lang === 'th' ? 'หน้าหลัก' : 'Home', show: true },
    { to: '/explore', label: lang === 'th' ? 'สำรวจ' : 'Explore', show: true },
    {
      to: '/my-activities',
      label: lang === 'th' ? 'กิจกรรมของฉัน' : 'My Activities',
      show: Boolean(user),
    },
    {
      to: '/buddy',
      label: lang === 'th' ? 'หาบัดดี้' : 'Find Buddy',
      show: Boolean(user),
    },
    {
      to: '/organizer',
      label: lang === 'th' ? 'ผู้จัด' : 'Organizer',
      show: Boolean(user && (isVerifiedOrganizer || organizer)),
    },
    {
      to: '/admin',
      label: lang === 'th' ? 'ผู้ดูแล' : 'Moderation',
      show: Boolean(user && isModerator),
    },
  ].filter((item) => item.show);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (onSearchChange) {
      onSearchChange(localSearch);
    } else {
      navigate(`/explore?q=${encodeURIComponent(localSearch.trim())}`);
    }
  };

  return (
    <div className="relative min-h-screen text-[#0F172A] dark:text-[#F8FAFC]">
      <WinterAtmosphere />

      {/* STICKY LUMA / THREADS-INSPIRED FROSTED TOP BAR */}
      <header className="sticky top-0 z-30 border-b border-slate-900/8 bg-white/86 backdrop-blur-[18px] saturate-140 dark:border-slate-800/80 dark:bg-[#0B1120]/85">
        <div className="flex w-full items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          {/* LEFT: SIGNATURE KBYOU BRAND WORDMARK + DESKTOP NAV PILLS */}
          <div className="flex items-center gap-5">
            <Link
              to="/"
              className="font-display shrink-0 text-2xl font-extrabold tracking-[-1.4px] text-[#0F172A] dark:text-white"
            >
              KB<span className="text-[#FF5A45]">YOU.</span>
            </Link>

            <nav aria-label="Primary Navigation" className="hidden items-center gap-1 lg:flex">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    `rounded-full px-3.5 py-2 text-sm font-semibold transition ${
                      isActive
                        ? 'bg-[#F1F5F9] font-bold text-[#0F172A] dark:bg-slate-800 dark:text-white'
                        : 'text-[#5B6475] hover:bg-[#F1F5F9] hover:text-[#0F172A] dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-white'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>

          {/* CENTER-RIGHT SEARCH BAR (DESKTOP) */}
          <form
            onSubmit={handleSearchSubmit}
            className="relative hidden min-w-0 max-w-md flex-1 md:block"
          >
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={onSearchChange ? (searchQuery ?? '') : localSearch}
              onChange={(e) => {
                if (onSearchChange) {
                  onSearchChange(e.target.value);
                } else {
                  setLocalSearch(e.target.value);
                }
              }}
              placeholder={
                lang === 'th'
                  ? 'ค้นหากิจกรรม ชมรม สถานที่...'
                  : 'Search activities, clubs...'
              }
              className="w-full rounded-full border border-slate-900/10 bg-[#F1F5F9]/85 py-2 pr-3.5 pl-9 text-xs font-medium text-[#0F172A] placeholder:text-slate-400 focus:border-[#6366F1] focus:bg-white focus:outline-none dark:border-slate-700/70 dark:bg-slate-800/80 dark:text-white dark:focus:bg-slate-900"
            />
          </form>

          {/* RIGHT ACTIONS */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {user && (
              <Link
                to="/activities/new"
                className="kb-primary-btn hidden items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold sm:inline-flex"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{tr('createActivity', lang)}</span>
              </Link>
            )}

            <button
              type="button"
              onClick={() => setLang(lang === 'en' ? 'th' : 'en')}
              title={lang === 'th' ? 'เปลี่ยนภาษา' : 'Switch language'}
              className="rounded-xl border border-slate-900/10 bg-white px-2.5 py-2 text-xs font-bold text-[#0F172A] transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {lang === 'en' ? 'EN' : 'TH'}
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle dark mode"
              className="rounded-xl border border-slate-900/10 bg-white p-2 text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {user && (
              <Link
                to="/notifications"
                aria-label="Notifications"
                className="relative rounded-xl border border-slate-900/10 bg-white p-2 text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#FF5A45] px-1 text-[10px] font-bold text-white tabular-nums shadow-xs">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </Link>
            )}

            {user && profile ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen((o) => !o)}
                  className="flex items-center gap-2 rounded-full p-0.5 ring-2 ring-transparent transition hover:ring-[#FF5A45]/40"
                >
                  <ProfileAvatar
                    name={profile.display_name || user.email || 'KB'}
                    avatarUrl={profile.avatar_url}
                    size="sm"
                  />
                </button>
                {menuOpen && (
                  <div
                    onMouseLeave={() => setMenuOpen(false)}
                    className="absolute right-0 mt-2 w-60 rounded-2xl border border-slate-900/10 bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-[#151E32]"
                  >
                    <div className="border-b border-slate-100 px-3 py-2 dark:border-slate-800">
                      <div className="truncate text-sm font-bold text-[#0F172A] dark:text-white">
                        {profile.display_name || 'KBU Member'}
                      </div>
                      <div className="truncate text-xs text-slate-500">{user.email}</div>
                    </div>
                    <Link
                      to="/profile"
                      onClick={() => setMenuOpen(false)}
                      className="mt-1 flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <UserIcon className="h-4 w-4 text-[#FF5A45]" />{' '}
                      {lang === 'th' ? 'โปรไฟล์ของฉัน' : 'Profile'}
                    </Link>
                    <Link
                      to="/buddy"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Users className="h-4 w-4 text-[#6366F1]" />{' '}
                      {lang === 'th' ? 'หาบัดดี้' : 'Find a Buddy'}
                    </Link>
                    <Link
                      to="/settings"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Settings className="h-4 w-4 text-slate-500" />{' '}
                      {lang === 'th' ? 'ตั้งค่า & ความชอบ' : 'Settings & Comfort'}
                    </Link>
                    {(isVerifiedOrganizer || organizer) && (
                      <Link
                        to="/organizer"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <Award className="h-4 w-4 text-[#FF5A45]" />{' '}
                        {lang === 'th' ? 'แดชบอร์ดผู้จัด' : 'Organizer Dashboard'}
                      </Link>
                    )}
                    {isModerator && (
                      <Link
                        to="/admin"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <ShieldAlert className="h-4 w-4 text-rose-500" />{' '}
                        {lang === 'th' ? 'ศูนย์ผู้ดูแลระบบ' : 'Moderation Console'}
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        void signOut();
                      }}
                      className="mt-1 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                    >
                      <LogOut className="h-4 w-4" /> {tr('signOut', lang)}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link
                to="/auth"
                className="kb-primary-btn inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>{tr('signIn', lang)}</span>
              </Link>
            )}
          </div>
        </div>

        {/* MOBILE SEARCH ROW */}
        <div className="border-t border-slate-900/5 px-4 py-2 md:hidden dark:border-slate-800">
          <form onSubmit={handleSearchSubmit} className="relative w-full">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={onSearchChange ? (searchQuery ?? '') : localSearch}
              onChange={(e) => {
                if (onSearchChange) {
                  onSearchChange(e.target.value);
                } else {
                  setLocalSearch(e.target.value);
                }
              }}
              placeholder={
                lang === 'th'
                  ? 'ค้นหากิจกรรม ชมรม สถานที่...'
                  : 'Search KBU activities, clubs, or places...'
              }
              className="w-full rounded-full border border-slate-900/10 bg-[#F1F5F9] py-1.5 pr-3 pl-9 text-xs text-[#0F172A] placeholder:text-slate-400 focus:border-[#6366F1] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </form>
        </div>
      </header>

      {/* MAIN CONTAINER */}
      <main className="relative z-10 w-full px-4 py-7 pb-32 sm:px-6 lg:px-8 lg:pb-24">
        {children}
      </main>

      {/* MOBILE BOTTOM NAVIGATION WITH FLOATING CORAL + BUTTON */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed right-0 bottom-0 left-0 z-40 border-t border-slate-900/10 bg-white/94 backdrop-blur-md lg:hidden dark:border-slate-800 dark:bg-[#0B1120]/94"
      >
        <div className="grid grid-cols-5 items-center px-1 py-1.5">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-bold ${
                isActive ? 'text-[#FF5A45]' : 'text-slate-500 dark:text-slate-400'
              }`
            }
          >
            <Home className="h-5 w-5" />
            <span>{lang === 'th' ? 'หน้าหลัก' : 'Home'}</span>
          </NavLink>

          <NavLink
            to="/explore"
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-bold ${
                isActive ? 'text-[#FF5A45]' : 'text-slate-500 dark:text-slate-400'
              }`
            }
          >
            <Compass className="h-5 w-5" />
            <span>{lang === 'th' ? 'สำรวจ' : 'Explore'}</span>
          </NavLink>

          <Link
            to="/activities/new"
            className="flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-bold text-[#FF5A45]"
          >
            <span className="-mt-6 flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-[#FF5A45] to-[#FF784F] text-white shadow-md">
              <Plus className="h-5 w-5" />
            </span>
            <span>{tr('create', lang)}</span>
          </Link>

          <NavLink
            to="/my-activities"
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-bold ${
                isActive ? 'text-[#FF5A45]' : 'text-slate-500 dark:text-slate-400'
              }`
            }
          >
            <CalendarCheck className="h-5 w-5" />
            <span>{lang === 'th' ? 'ของฉัน' : 'My Events'}</span>
          </NavLink>

          <NavLink
            to="/buddy"
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-bold ${
                isActive ? 'text-[#FF5A45]' : 'text-slate-500 dark:text-slate-400'
              }`
            }
          >
            <Users className="h-5 w-5" />
            <span>{lang === 'th' ? 'บัดดี้' : 'Buddy'}</span>
          </NavLink>
        </div>
      </nav>
    </div>
  );
}
