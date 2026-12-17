import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import {
  Clock,
  Flame,
  CheckCircle2,
  XCircle,
  Sparkles,
  ArrowRight,
  RotateCcw,
  Award,
  Loader2,
  BookOpen,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const QUESTION_TIMER_SEC = 30;

const QuizPage = () => {
  const { chapterId } = useParams();
  const { t, i18n } = useTranslation();
  const { updateUserState } = useAuth();
  const navigate = useNavigate();
  const lang = i18n.language === 'ur' ? 'ur' : 'en';

  const [chapter, setChapter] = useState(null);
  const [mcqs, setMcqs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(QUESTION_TIMER_SEC);
  const [streakInQuiz, setStreakInQuiz] = useState(0);
  const [selectedIdx, setSelectedIdx] = useState(null);
  const [answerFeedback, setAnswerFeedback] = useState(null);
  const [submittingAnswer, setSubmittingAnswer] = useState(false);

  const [correctCount, setCorrectCount] = useState(0);
  const [sessionXP, setSessionXP] = useState(0);
  const [unlockedBadges, setUnlockedBadges] = useState([]);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    const loadQuiz = async () => {
      setLoading(true);
      try {
        const { data } = await api.get(`/chapters/${chapterId}/quiz`);
        setChapter(data.chapter);
        setMcqs(data.mcqs || []);
      } catch (err) {
        console.error('Failed to load quiz:', err);
      } finally {
        setLoading(false);
      }
    };
    loadQuiz();
  }, [chapterId]);

  // Countdown timer for active unanswered question
  useEffect(() => {
    if (loading || finished || answerFeedback || mcqs.length === 0) return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [loading, finished, answerFeedback, mcqs.length]);

  const handleSelectOption = async (optIdx) => {
    if (answerFeedback || submittingAnswer) return;
    const currentMcq = mcqs[currentIdx];
    setSelectedIdx(optIdx);
    setSubmittingAnswer(true);

    try {
      const { data } = await api.post('/quiz/answer', {
        mcqId: currentMcq._id,
        selectedIndex: optIdx,
        timeRemainingSec: timeLeft,
        streakInQuiz,
      });

      setAnswerFeedback(data);
      setSessionXP((prev) => prev + (data.xpEarned || 0));
      if (data.isCorrect) {
        setCorrectCount((prev) => prev + 1);
        setStreakInQuiz((prev) => prev + 1);
      } else {
        setStreakInQuiz(0);
      }
      if (data.newlyUnlockedBadges?.length) {
        setUnlockedBadges((prev) => [...prev, ...data.newlyUnlockedBadges]);
      }
      if (data.user) {
        updateUserState(data.user);
      }
    } catch (err) {
      console.error('Error submitting answer:', err);
    } finally {
      setSubmittingAnswer(false);
    }
  };

  const handleNext = async () => {
    if (currentIdx + 1 < mcqs.length) {
      setCurrentIdx((prev) => prev + 1);
      setSelectedIdx(null);
      setAnswerFeedback(null);
      setTimeLeft(QUESTION_TIMER_SEC);
    } else {
      const scorePct = mcqs.length > 0 ? Math.round((correctCount / mcqs.length) * 100) : 0;
      try {
        const { data } = await api.post('/quiz/complete-chapter', {
          chapterId,
          scorePercentage: scorePct,
        });
        if (data.completionBonusXP) {
          setSessionXP((prev) => prev + data.completionBonusXP);
        }
        if (data.newlyUnlockedBadges?.length) {
          setUnlockedBadges((prev) => [...prev, ...data.newlyUnlockedBadges]);
        }
        if (data.user) {
          updateUserState(data.user);
        }
      } catch (err) {
        console.error('Failed to finalize chapter:', err);
      }
      setFinished(true);
    }
  };

  const handleReplay = () => {
    setCurrentIdx(0);
    setTimeLeft(QUESTION_TIMER_SEC);
    setStreakInQuiz(0);
    setSelectedIdx(null);
    setAnswerFeedback(null);
    setCorrectCount(0);
    setSessionXP(0);
    setUnlockedBadges([]);
    setFinished(false);
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-deep dark:text-gold-royal" />
      </div>
    );
  }

  if (!mcqs.length) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <BookOpen className="w-12 h-12 mx-auto text-gold-royal" />
        <h2 className="text-xl font-bold">{chapter?.title?.[lang]}</h2>
        <p className="text-slate-600 dark:text-slate-300">{t('quiz.noQuestions')}</p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-deep text-white font-bold"
        >
          {t('quiz.backToMap')}
        </Link>
      </div>
    );
  }

  if (finished) {
    const scorePct = Math.round((correctCount / mcqs.length) * 100);
    return (
      <div className="max-w-xl mx-auto px-4 py-10">
        <motion.div
          initial={{ scale: 0.94, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="rounded-3xl bg-white dark:bg-slate-dark gold-border-card p-6 sm:p-8 text-center shadow-islamic space-y-6"
        >
          <div className="w-16 h-16 rounded-2xl bg-gold-royal/20 text-gold-dark dark:text-gold-royal flex items-center justify-center mx-auto">
            <Award className="w-9 h-9" />
          </div>
          <div>
            <h2 className="text-2xl font-extrabold text-emerald-deep dark:text-gold-light">
              {t('quiz.summaryTitle')}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              {chapter?.title?.[lang] || chapter?.title?.en}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-2xl bg-emerald-soft dark:bg-slate-800 p-4">
              <div className="text-xs font-bold text-slate-500 dark:text-slate-400">
                {t('quiz.scoreLabel')}
              </div>
              <div className="text-3xl font-extrabold text-emerald-deep dark:text-white mt-1">
                {scorePct}%
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                {correctCount}/{mcqs.length}
              </div>
            </div>

            <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/30 p-4 border border-gold-royal/30">
              <div className="text-xs font-bold text-gold-dark dark:text-gold-light">
                {t('quiz.xpEarned')}
              </div>
              <div className="text-3xl font-extrabold text-gold-dark dark:text-gold-royal mt-1">
                +{sessionXP}
              </div>
              <div className="text-xs text-gold-dark/80 dark:text-gold-light/80 mt-0.5">XP</div>
            </div>
          </div>

          {unlockedBadges.length > 0 && (
            <div className="rounded-2xl bg-emerald-deep text-white p-4 text-left space-y-2">
              <div className="text-xs font-bold uppercase text-gold-light">
                {t('stats.badges')}
              </div>
              <div className="flex flex-wrap gap-2">
                {unlockedBadges.map((b, i) => (
                  <span
                    key={`${b.id}-${i}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold-royal text-emerald-deep text-xs font-extrabold"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {b.title?.[lang] || b.title?.en}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              type="button"
              onClick={handleReplay}
              className="flex-1 inline-flex items-center justify-center gap-2 py-3 rounded-xl border border-emerald-deep text-emerald-deep dark:text-gold-light font-bold"
            >
              <RotateCcw className="w-4 h-4" />
              {t('quiz.retryQuiz')}
            </button>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="flex-1 inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-emerald-deep text-white font-bold shadow"
            >
              {t('quiz.backToMap')}
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  const currentMcq = mcqs[currentIdx];
  const progressPct = Math.round(((currentIdx + (answerFeedback ? 1 : 0)) / mcqs.length) * 100);

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 sm:py-10 space-y-5">
      {/* Top Status Bar */}
      <div className="rounded-2xl bg-white dark:bg-slate-dark gold-border-card p-4 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-gold-dark dark:text-gold-royal">
              {chapter?.title?.[lang] || chapter?.title?.en}
            </span>
            <h1 className="text-base sm:text-lg font-extrabold text-emerald-deep dark:text-white">
              {t('quiz.questionOf', { current: currentIdx + 1, total: mcqs.length })}
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 text-xs font-bold border border-amber-200 dark:border-amber-800">
              <Flame className="w-4 h-4" />
              {t('quiz.streak')}: {streakInQuiz}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border ${
                timeLeft <= 8
                  ? 'bg-red-50 text-red-600 border-red-200 dark:bg-red-950/40 dark:text-red-300'
                  : 'bg-emerald-soft text-emerald-deep border-emerald-deep/20 dark:bg-slate-800 dark:text-gold-light'
              }`}
            >
              <Clock className="w-4 h-4" />
              {timeLeft}s
            </span>
          </div>
        </div>

        <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-emerald-deep to-gold-royal transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Question Card */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentMcq._id}
          initial={{ opacity: 0, x: 15 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -15 }}
          className="rounded-3xl bg-white dark:bg-slate-dark gold-border-card p-6 sm:p-8 shadow-islamic space-y-6"
        >
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white leading-relaxed">
            {currentMcq.question?.[lang] || currentMcq.question?.en || currentMcq.question?.ur}
          </h2>

          <div className="space-y-3">
            {currentMcq.options.map((opt, idx) => {
              const isSelected = selectedIdx === idx;
              const isCorrectOption = answerFeedback && answerFeedback.correctIndex === idx;
              const isWrongSelection =
                answerFeedback && isSelected && !answerFeedback.isCorrect;

              let btnStyle =
                'border-ivory-border dark:border-slate-700 bg-ivory-warm/60 dark:bg-slate-darker hover:border-emerald-deep hover:bg-emerald-soft/60 dark:hover:bg-slate-800';
              if (isCorrectOption) {
                btnStyle =
                  'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 ring-2 ring-emerald-500/30';
              } else if (isWrongSelection) {
                btnStyle =
                  'border-red-500 bg-red-50 dark:bg-red-950/50 text-red-800 dark:text-red-200';
              }

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={Boolean(answerFeedback) || submittingAnswer}
                  onClick={() => handleSelectOption(idx)}
                  className={`w-full text-start p-4 rounded-2xl border-2 transition flex items-center justify-between gap-3 ${btnStyle}`}
                >
                  <div className="flex items-center gap-3">
                    <span className="w-8 h-8 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-sm font-extrabold text-emerald-deep dark:text-gold-light shrink-0">
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span className="font-semibold text-base">
                      {opt?.[lang] || opt?.en || opt?.ur}
                    </span>
                  </div>
                  {isCorrectOption && <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />}
                  {isWrongSelection && <XCircle className="w-5 h-5 text-red-500 shrink-0" />}
                </button>
              );
            })}
          </div>

          {/* Immediate Seerah Learning Fact / Explanation */}
          {answerFeedback && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className={`rounded-2xl p-4 sm:p-5 border ${
                answerFeedback.isCorrect
                  ? 'bg-emerald-soft dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700'
                  : 'bg-amber-50 dark:bg-amber-950/30 border-gold-royal/60'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <div className="font-extrabold text-sm flex items-center gap-2 text-emerald-deep dark:text-gold-light">
                  <Sparkles className="w-4 h-4 text-gold-royal" />
                  <span>
                    {answerFeedback.isCorrect ? t('quiz.correct') : t('quiz.incorrect')}
                  </span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-gold-royal text-emerald-deep text-xs font-extrabold">
                  +{answerFeedback.xpEarned} XP
                </span>
              </div>

              {(answerFeedback.explanation?.[lang] ||
                answerFeedback.explanation?.en ||
                answerFeedback.explanation?.ur) && (
                <>
                  <div className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400 mt-2">
                    {t('quiz.learningFact')}
                  </div>
                  <p className="text-sm sm:text-base text-slate-800 dark:text-slate-200 mt-1 leading-relaxed">
                    {answerFeedback.explanation?.[lang] ||
                      answerFeedback.explanation?.en ||
                      answerFeedback.explanation?.ur}
                  </p>
                </>
              )}

              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={handleNext}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-deep hover:bg-emerald-rich text-white font-bold text-sm shadow transition"
                >
                  <span>
                    {currentIdx + 1 < mcqs.length ? t('quiz.nextQuestion') : t('quiz.finishChapter')}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

export default QuizPage;
