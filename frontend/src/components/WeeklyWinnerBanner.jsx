import React from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Crown, MapPin, Sparkles, Target } from 'lucide-react';
import IslamicAvatar from './IslamicAvatar';

const WeeklyWinnerBanner = ({ winner }) => {
  const { t } = useTranslation();

  if (!winner) {
    return (
      <div className="rounded-2xl bg-gradient-to-r from-amber-50 via-yellow-50 to-amber-100 dark:from-slate-800 dark:via-slate-800 dark:to-emerald-deep/40 border border-gold-royal/50 p-4 sm:p-5 flex items-center gap-3 shadow-gold">
        <div className="w-11 h-11 rounded-xl bg-gold-royal/20 text-gold-dark dark:text-gold-royal flex items-center justify-center shrink-0">
          <Crown className="w-6 h-6" />
        </div>
        <p className="text-sm sm:text-base font-semibold text-emerald-deep dark:text-gold-light">
          {t('winner.noWinner')}
        </p>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45 }}
      className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#B48811] via-[#D4AF37] to-[#E5C158] text-slate-900 p-4 sm:p-6 shadow-gold border border-yellow-200/70"
    >
      <div className="islamic-hero-pattern absolute inset-0 opacity-30 pointer-events-none" />
      <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="relative">
            <IslamicAvatar
              type={winner.avatar}
              size={64}
              className="ring-4 ring-white/80 shadow-lg"
            />
            <div className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-emerald-deep text-gold-royal flex items-center justify-center shadow border border-white">
              <Crown className="w-4 h-4" />
            </div>
          </div>

          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-deep text-gold-light text-xs font-bold mb-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{t('winner.badge')}</span>
              {winner.weekLabel && <span className="opacity-80">• {winner.weekLabel}</span>}
            </div>
            <h3 className="text-xl sm:text-2xl font-extrabold text-emerald-deep">
              {winner.fullName}
            </h3>
            <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm font-semibold text-slate-800 mt-0.5">
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" />
                {winner.city}
              </span>
              <span className="px-2 py-0.5 rounded-md bg-white/50 text-emerald-deep">
                {winner.ageGroup} yrs
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 sm:gap-4">
          <div className="bg-white/85 backdrop-blur rounded-xl px-4 py-2.5 text-center min-w-[95px] shadow-sm">
            <div className="text-[11px] uppercase tracking-wide font-bold text-slate-600">
              {t('winner.score')}
            </div>
            <div className="text-xl font-extrabold text-emerald-deep">{winner.weeklyXP} XP</div>
          </div>
          <div className="bg-white/85 backdrop-blur rounded-xl px-4 py-2.5 text-center min-w-[95px] shadow-sm">
            <div className="text-[11px] uppercase tracking-wide font-bold text-slate-600 flex items-center justify-center gap-1">
              <Target className="w-3 h-3" />
              {t('winner.accuracy')}
            </div>
            <div className="text-xl font-extrabold text-emerald-deep">{winner.accuracy || 0}%</div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default WeeklyWinnerBanner;
