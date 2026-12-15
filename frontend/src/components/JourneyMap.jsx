import React from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import {
  Sun,
  ShieldCheck,
  Compass,
  Landmark,
  Sword,
  Flag,
  ScrollText,
  Scale,
  BookOpen,
  Play,
  CheckCircle2,
  FileText,
  Sparkles,
} from 'lucide-react';

const ICON_MAP = {
  Sun,
  ShieldCheck,
  Compass,
  Landmark,
  Sword,
  Flag,
  ScrollText,
  Scale,
  BookOpen,
};

const JourneyMap = ({ chapters = [], user }) => {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'ur' ? 'ur' : 'en';

  const getProgressForChapter = (chapterId) => {
    if (!user?.chapterProgress) return null;
    return user.chapterProgress.find((cp) => String(cp.chapterId) === String(chapterId));
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-emerald-deep dark:text-gold-light">
            {t('chapters.title')}
          </h2>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 mt-1">
            {t('chapters.subtitle')}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {chapters.map((chapter, index) => {
          const IconComponent = ICON_MAP[chapter.icon] || BookOpen;
          const progress = getProgressForChapter(chapter._id);
          const isCompleted = Boolean(progress?.completed);
          const answeredCount = progress?.answeredMcqIds?.length || 0;
          const pct =
            chapter.mcqCount > 0
              ? Math.min(100, Math.round((answeredCount / chapter.mcqCount) * 100))
              : 0;

          return (
            <motion.div
              key={chapter._id}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: index * 0.05 }}
              whileHover={{ y: -3 }}
              className="group relative rounded-2xl bg-white dark:bg-slate-dark gold-border-card p-5 shadow-islamic flex flex-col justify-between transition-all"
            >
              {/* Top Header */}
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    <div className="relative w-12 h-12 rounded-2xl bg-emerald-deep text-gold-royal flex items-center justify-center shrink-0 shadow-sm border border-gold-royal/40">
                      <IconComponent className="w-6 h-6" />
                      <span className="absolute -top-2 -left-2 w-6 h-6 rounded-full bg-gold-royal text-emerald-deep text-xs font-extrabold flex items-center justify-center shadow">
                        {chapter.order}
                      </span>
                    </div>
                    <div>
                      {chapter.period?.[lang] && (
                        <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-gold-dark dark:text-gold-royal">
                          {chapter.period[lang]}
                        </span>
                      )}
                      <h3 className="text-lg font-bold text-slate-900 dark:text-white leading-snug">
                        {chapter.title?.[lang] || chapter.title?.en}
                      </h3>
                    </div>
                  </div>

                  {isCompleted ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 dark:bg-emerald-900/50 text-emerald-deep dark:text-emerald-300 text-xs font-bold shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {t('chapters.completed')}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100/80 dark:bg-amber-900/30 text-gold-dark dark:text-gold-light text-xs font-bold shrink-0">
                      <Sparkles className="w-3.5 h-3.5" />+{chapter.xpReward} XP
                    </span>
                  )}
                </div>

                <p className="text-sm text-slate-600 dark:text-slate-300 mt-3 leading-relaxed">
                  {chapter.description?.[lang] || chapter.description?.en}
                </p>

                {/* Progress Bar */}
                <div className="mt-4 space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
                    <span>
                      {chapter.mcqCount} {t('chapters.questionsCount')} • {chapter.bookCount}{' '}
                      {t('chapters.booksCount')}
                    </span>
                    <span>{pct}%</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-deep to-gold-royal transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-5 pt-4 border-t border-ivory-border dark:border-slate-700/70 flex flex-wrap gap-2.5">
                <Link
                  to={user ? `/quiz/${chapter._id}` : '/login'}
                  className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-deep hover:bg-emerald-rich text-white text-sm font-bold shadow-sm transition"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>{t('chapters.startQuiz')}</span>
                </Link>

                <Link
                  to={`/library?chapter=${chapter._id}`}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-gold-royal/50 bg-gold-royal/10 hover:bg-gold-royal/20 text-emerald-deep dark:text-gold-light text-sm font-bold transition"
                >
                  <FileText className="w-4 h-4" />
                  <span>{t('chapters.readBook')}</span>
                </Link>
              </div>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
};

export default JourneyMap;
