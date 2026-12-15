import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { Trophy, Flame, Target, Award, CheckCircle2, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import IslamicAvatar from '../components/IslamicAvatar';

const DashboardPage = () => {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const lang = i18n.language === 'ur' ? 'ur' : 'en';
  const [chapters, setChapters] = useState([]);

  useEffect(() => {
    api
      .get('/chapters')
      .then((res) => setChapters(res.data.chapters || []))
      .catch(() => {});
  }, []);

  if (!user) return null;

  const xpSeries =
    user.xpHistory && user.xpHistory.length > 0
      ? user.xpHistory.map((h) => ({
          date: h.date.slice(5),
          xp: h.xp,
          accuracy:
            h.correct + h.wrong > 0 ? Math.round((h.correct / (h.correct + h.wrong)) * 100) : 0,
        }))
      : [{ date: 'Today', xp: user.totalXP || 0, accuracy: user.accuracy || 0 }];

  const chapterMasteryData = chapters.map((ch) => {
    const prog = user.chapterProgress?.find((cp) => String(cp.chapterId) === String(ch._id));
    const answered = prog?.answeredMcqIds?.length || 0;
    const completion =
      ch.mcqCount > 0 ? Math.min(100, Math.round((answered / ch.mcqCount) * 100)) : 0;
    return {
      name: `Ch ${ch.order}`,
      fullTitle: ch.title?.[lang] || ch.title?.en,
      completion,
      bestScore: prog?.bestScore || 0,
    };
  });

  const completedChaptersCount =
    user.chapterProgress?.filter((cp) => cp.completed).length || 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-7">
      {/* Profile Header */}
      <div className="rounded-3xl bg-gradient-to-r from-emerald-deep to-[#047857] text-white p-6 sm:p-8 shadow-islamic border border-gold-royal/40 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <IslamicAvatar type={user.avatar} size={76} className="ring-4 ring-gold-royal/70" />
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold">{user.fullName}</h1>
            <p className="text-sm text-emerald-100">
              @{user.username} • {user.city} • {user.ageGroup} yrs
              {user.schoolOrMadrasa ? ` • ${user.schoolOrMadrasa}` : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-4 py-2 rounded-2xl bg-white/10 border border-gold-royal/40 text-center">
            <div className="text-xs text-gold-light font-bold">{t('stats.chaptersCompleted')}</div>
            <div className="text-2xl font-extrabold">
              {completedChaptersCount}/{chapters.length || 8}
            </div>
          </div>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: t('stats.totalXP'),
            value: `${user.totalXP} XP`,
            icon: Trophy,
            color: 'text-gold-dark dark:text-gold-royal',
          },
          {
            label: t('stats.weeklyXP'),
            value: `${user.weeklyXP} XP`,
            icon: Sparkles,
            color: 'text-emerald-deep dark:text-emerald-300',
          },
          {
            label: t('stats.accuracy'),
            value: `${user.accuracy}%`,
            icon: Target,
            color: 'text-sky-600 dark:text-sky-400',
          },
          {
            label: t('stats.streak'),
            value: `${user.streakDays} d`,
            icon: Flame,
            color: 'text-amber-600 dark:text-amber-400',
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-2xl bg-white dark:bg-slate-dark gold-border-card p-5 shadow-sm"
            >
              <Icon className={`w-6 h-6 ${card.color} mb-2`} />
              <div className="text-xs font-bold text-slate-500 dark:text-slate-400">
                {card.label}
              </div>
              <div className="text-2xl font-extrabold text-slate-900 dark:text-white mt-0.5">
                {card.value}
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-white dark:bg-slate-dark gold-border-card p-5 shadow-islamic">
          <h2 className="text-lg font-extrabold text-emerald-deep dark:text-gold-light mb-4">
            {t('stats.performanceChart')}
          </h2>
          <div className="h-64" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={xpSeries}>
                <defs>
                  <linearGradient id="xpGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#064E3B" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#064E3B" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="xp"
                  stroke="#064E3B"
                  strokeWidth={2.5}
                  fill="url(#xpGradient)"
                  name="XP Earned"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-dark gold-border-card p-5 shadow-islamic">
          <h2 className="text-lg font-extrabold text-emerald-deep dark:text-gold-light mb-4">
            {t('stats.chapterMastery')}
          </h2>
          <div className="h-64" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chapterMasteryData}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar
                  dataKey="completion"
                  fill="#D4AF37"
                  radius={[6, 6, 0, 0]}
                  name="Completion %"
                />
                <Bar
                  dataKey="bestScore"
                  fill="#064E3B"
                  radius={[6, 6, 0, 0]}
                  name="Best Score %"
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Badges Showcase */}
      <div className="rounded-2xl bg-white dark:bg-slate-dark gold-border-card p-6 shadow-islamic">
        <div className="flex items-center gap-2 mb-4">
          <Award className="w-5 h-5 text-gold-royal" />
          <h2 className="text-lg font-extrabold text-emerald-deep dark:text-gold-light">
            {t('stats.badges')} ({user.badges?.length || 0})
          </h2>
        </div>

        {user.badges && user.badges.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {user.badges.map((b, i) => (
              <div
                key={`${b.id}-${i}`}
                className="flex items-center gap-3 p-3.5 rounded-xl bg-emerald-soft dark:bg-slate-800 border border-gold-royal/40"
              >
                <div className="w-10 h-10 rounded-xl bg-gold-royal text-emerald-deep flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-bold text-sm text-emerald-deep dark:text-gold-light">
                    {b.title?.[lang] || b.title?.en}
                  </div>
                  <div className="text-xs text-slate-500">
                    {new Date(b.earnedAt).toLocaleDateString()}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Answer chapter MCQs and keep a daily streak to unlock Seerah badges!
          </p>
        )}
      </div>
    </div>
  );
};

export default DashboardPage;
