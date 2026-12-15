import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Compass,
  BookOpen,
  Trophy,
  BarChart3,
  Shield,
  Sun,
  Moon,
  Languages,
  LogOut,
  Menu,
  X,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import IslamicAvatar from './IslamicAvatar';
import api from '../services/api';

const Navbar = () => {
  const { t, i18n } = useTranslation();
  const { user, logout, updateUserState } = useAuth();
  const { darkMode, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isUrdu = i18n.language === 'ur';

  const handleToggleLanguage = async () => {
    const nextLang = isUrdu ? 'en' : 'ur';
    localStorage.setItem('seerah_lang_manual', '1');
    await i18n.changeLanguage(nextLang);
    if (user) {
      try {
        const { data } = await api.patch('/auth/profile', { preferredLanguage: nextLang });
        updateUserState(data.user);
      } catch {
        // Ignore network error for language toggle
      }
    }
  };

  const navItems = [
    { to: '/', label: t('nav.journey'), icon: Compass, show: true },
    { to: '/dashboard', label: t('nav.dashboard'), icon: BarChart3, show: !!user },
    { to: '/library', label: t('nav.library'), icon: BookOpen, show: true },
    { to: '/leaderboard', label: t('nav.leaderboard'), icon: Trophy, show: true },
    { to: '/admin', label: t('nav.admin'), icon: Shield, show: user?.role === 'admin' },
  ].filter((item) => item.show);

  const isActive = (path) =>
    path === '/' ? location.pathname === '/' : location.pathname.startsWith(path);

  return (
    <header className="sticky top-0 z-40 border-b border-gold-royal/30 bg-white/90 dark:bg-slate-darker/95 backdrop-blur-md shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        {/* Brand */}
        <Link to="/" className="flex items-center gap-2.5 shrink-0">
          <div className="w-10 h-10 rounded-xl bg-emerald-deep text-gold-royal flex items-center justify-center border border-gold-royal/50 shadow-sm">
            <Sparkles className="w-5 h-5" />
          </div>
          <div className="leading-tight">
            <div className="font-bold text-base sm:text-lg text-emerald-deep dark:text-gold-light">
              {t('appName')}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 hidden sm:block">
              {t('appSubtitle')}
            </div>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold transition-all ${
                  active
                    ? 'bg-emerald-deep text-white shadow-sm'
                    : 'text-slate-700 dark:text-slate-200 hover:bg-emerald-soft dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          {/* Prominent Bilingual Toggle */}
          <button
            type="button"
            onClick={handleToggleLanguage}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-gold-royal/50 bg-gold-royal/10 hover:bg-gold-royal/20 text-emerald-deep dark:text-gold-light text-xs sm:text-sm font-bold transition"
            title="Switch Language / زبان تبدیل کریں"
          >
            <Languages className="w-4 h-4 text-gold-dark dark:text-gold-royal" />
            <span>{isUrdu ? 'English' : 'اردو'}</span>
          </button>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            className="p-2 rounded-xl border border-ivory-border dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition"
            aria-label="Toggle Dark Mode"
          >
            {darkMode ? <Sun className="w-4 h-4 text-gold-royal" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* User Info / Auth */}
          {user ? (
            <div className="hidden sm:flex items-center gap-2.5 pl-1">
              <Link
                to="/dashboard"
                className="flex items-center gap-2 px-2.5 py-1 rounded-xl bg-emerald-soft dark:bg-slate-800 border border-emerald-deep/15 dark:border-gold-royal/25"
              >
                <IslamicAvatar type={user.avatar} size={30} />
                <div className="text-xs leading-tight">
                  <div className="font-bold text-emerald-deep dark:text-white max-w-[110px] truncate">
                    {user.fullName}
                  </div>
                  <div className="text-gold-dark dark:text-gold-royal font-semibold">
                    {user.totalXP} XP
                  </div>
                </div>
              </Link>
              <button
                type="button"
                onClick={() => {
                  logout();
                  navigate('/');
                }}
                className="p-2 rounded-xl text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition"
                title={t('nav.logout')}
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <Link
                to="/login"
                className="px-3.5 py-2 rounded-xl text-sm font-semibold text-emerald-deep dark:text-gold-light hover:bg-emerald-soft dark:hover:bg-slate-800 transition"
              >
                {t('nav.login')}
              </Link>
              <Link
                to="/register"
                className="px-3.5 py-2 rounded-xl text-sm font-semibold bg-emerald-deep hover:bg-emerald-rich text-white shadow-sm transition"
              >
                {t('nav.register')}
              </Link>
            </div>
          )}

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMobileOpen((p) => !p)}
            className="lg:hidden p-2 rounded-xl border border-ivory-border dark:border-slate-700 text-slate-700 dark:text-slate-200"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-ivory-border dark:border-slate-800 bg-white dark:bg-slate-darker px-4 py-3 space-y-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold ${
                  isActive(item.to)
                    ? 'bg-emerald-deep text-white'
                    : 'text-slate-700 dark:text-slate-200 hover:bg-emerald-soft dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
          {user ? (
            <div className="pt-2 border-t border-ivory-border dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <IslamicAvatar type={user.avatar} size={34} />
                <div className="text-xs">
                  <div className="font-bold">{user.fullName}</div>
                  <div className="text-gold-dark dark:text-gold-royal">{user.totalXP} XP</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  logout();
                  setMobileOpen(false);
                  navigate('/');
                }}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-50 text-red-600 text-xs font-semibold"
              >
                <LogOut className="w-3.5 h-3.5" />
                {t('nav.logout')}
              </button>
            </div>
          ) : (
            <div className="pt-2 border-t border-ivory-border dark:border-slate-800 flex gap-2">
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="flex-1 text-center py-2 rounded-xl border border-emerald-deep text-emerald-deep dark:text-gold-light font-semibold text-sm"
              >
                {t('nav.login')}
              </Link>
              <Link
                to="/register"
                onClick={() => setMobileOpen(false)}
                className="flex-1 text-center py-2 rounded-xl bg-emerald-deep text-white font-semibold text-sm"
              >
                {t('nav.register')}
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
};

export default Navbar;
