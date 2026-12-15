import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Compass, BookOpen, Flame, Trophy, Sparkles, Target } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import WeeklyWinnerBanner from '../components/WeeklyWinnerBanner';
import JourneyMap from '../components/JourneyMap';
import IslamicAvatar from '../components/IslamicAvatar';

const HomePage = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [chapters, setChapters] = useState([]);
  const [activeWinner, setActiveWinner] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadHomeData = async () => {
      try {
        const [chRes, winRes] = await Promise.all([
          api.get('/chapters'),
          api.get('/leaderboard/winner-banner'),
        ]);
        setChapters(chRes.data.chapters || []);
        setActiveWinner(winRes.data.activeWinner || null);
      } catch (err) {
        console.error('Failed to load home data:', err);
      } finally {
        setLoading(false);
      }
    };
    loadHomeData();
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8">
      {/* Hero Banner */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-deep via-[#065F46] to-[#022C22] text-white p-6 sm:p-10 shadow-islamic border border-gold-royal/40"
      >
        <div className="islamic-hero-pattern absolute inset-0 pointer-events-none" />
        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gold-royal/20 border border-gold-royal/50 text-gold-light text-xs sm:text-sm font-bold">
              <Sparkles className="w-4 h-4 text-gold-royal" />
              <span>
                {t('hero.greeting')}
                {user ? `, ${user.fullName}` : ''}!
              </span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight">
              {t('hero.title')}
            </h1>
            <p className="text-sm sm:text-base text-emerald-100/90 leading-relaxed">
              {t('hero.subtitle')}
            </p>

            <div className="pt-2 flex flex-wrap gap-3">
              {chapters[0] && (
                <Link
                  to={user ? `/quiz/${chapters[0]._id}` : '/register'}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-gold-royal hover:bg-gold-light text-emerald-deep font-extrabold text-sm shadow-gold transition"
                >
                  <Compass className="w-4 h-4" />
                  <span>{user ? t('hero.startJourney') : t('nav.register')}</span>
                </Link>
              )}
              <Link
                to="/library"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 text-white font-bold text-sm transition"
              >
                <BookOpen className="w-4 h-4" />
                <span>{t('hero.viewLibrary')}</span>
              </Link>
            </div>
          </div>

          {/* Quick User Stats Card */}
          {user && (
            <div className="bg-white/10 backdrop-blur-md border border-gold-royal/30 rounded-2xl p-4 sm:p-5 min-w-[260px] space-y-3">
              <div className="flex items-center gap-3">
                <IslamicAvatar type={user.avatar} size={50} />
                <div>
                  <div className="font-bold text-base">{user.fullName}</div>
                  <div className="text-xs text-gold-light">
                    {user.city} • {user.ageGroup}
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center pt-1">
                <div className="bg-black/20 rounded-xl p-2">
                  <Trophy className="w-4 h-4 text-gold-royal mx-auto mb-0.5" />
                  <div className="text-sm font-extrabold">{user.totalXP}</div>
                  <div className="text-[10px] text-emerald-100">XP</div>
                </div>
                <div className="bg-black/20 rounded-xl p-2">
                  <Flame className="w-4 h-4 text-amber-400 mx-auto mb-0.5" />
                  <div className="text-sm font-extrabold">{user.streakDays}</div>
                  <div className="text-[10px] text-emerald-100">{t('stats.streak')}</div>
                </div>
                <div className="bg-black/20 rounded-xl p-2">
                  <Target className="w-4 h-4 text-emerald-300 mx-auto mb-0.5" />
                  <div className="text-sm font-extrabold">{user.accuracy}%</div>
                  <div className="text-[10px] text-emerald-100">{t('stats.accuracy')}</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </motion.section>

      {/* Golden Weekly Winner Banner */}
      <WeeklyWinnerBanner winner={activeWinner} />

      {/* 8-Stage Seerah Journey Map */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-52 rounded-2xl bg-white/70 dark:bg-slate-800/60 animate-pulse border border-ivory-border dark:border-slate-700"
            />
          ))}
        </div>
      ) : (
        <JourneyMap chapters={chapters} user={user} />
      )}
    </div>
  );
};

export default HomePage;
