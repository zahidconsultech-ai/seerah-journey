import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Trophy, Medal, Crown, Loader2 } from 'lucide-react';
import api from '../services/api';
import IslamicAvatar from '../components/IslamicAvatar';
import WeeklyWinnerBanner from '../components/WeeklyWinnerBanner';

const AGE_FILTERS = ['all', '10-12', '13-15', '16-18'];

const LeaderboardPage = () => {
  const { t } = useTranslation();
  const [ageGroup, setAgeGroup] = useState('all');
  const [leaders, setLeaders] = useState([]);
  const [activeWinner, setActiveWinner] = useState(null);
  const [pastWinners, setPastWinners] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadLeaderboard = async () => {
      setLoading(true);
      try {
        const { data } = await api.get(`/leaderboard?ageGroup=${ageGroup}`);
        setLeaders(data.leaders || []);
        setActiveWinner(data.activeWinner || null);
        setPastWinners(data.pastWinners || []);
      } catch (err) {
        console.error('Failed to load leaderboard:', err);
      } finally {
        setLoading(false);
      }
    };
    loadLeaderboard();
  }, [ageGroup]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-7">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-emerald-deep dark:text-gold-light flex items-center gap-2.5">
            <Trophy className="w-7 h-7 text-gold-royal" />
            <span>{t('leaderboard.title')}</span>
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 mt-1">
            {t('leaderboard.subtitle')}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {AGE_FILTERS.map((ag) => (
            <button
              key={ag}
              type="button"
              onClick={() => setAgeGroup(ag)}
              className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition ${
                ageGroup === ag
                  ? 'bg-emerald-deep text-white shadow'
                  : 'bg-white dark:bg-slate-dark border border-ivory-border dark:border-slate-700 hover:border-emerald-deep'
              }`}
            >
              {ag === 'all' ? t('leaderboard.allAges') : `${ag} yrs`}
            </button>
          ))}
        </div>
      </div>

      <WeeklyWinnerBanner winner={activeWinner} />

      <div className="rounded-3xl bg-white dark:bg-slate-dark gold-border-card shadow-islamic overflow-hidden">
        {loading ? (
          <div className="py-16 flex justify-center">
            <Loader2 className="w-7 h-7 animate-spin text-emerald-deep dark:text-gold-royal" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-emerald-deep text-white">
                <tr>
                  <th className="py-3.5 px-4 text-start">{t('leaderboard.rank')}</th>
                  <th className="py-3.5 px-4 text-start">{t('leaderboard.student')}</th>
                  <th className="py-3.5 px-4 text-start">{t('leaderboard.city')}</th>
                  <th className="py-3.5 px-4 text-start">{t('leaderboard.ageGroup')}</th>
                  <th className="py-3.5 px-4 text-end">{t('leaderboard.weeklyXP')}</th>
                  <th className="py-3.5 px-4 text-end">{t('leaderboard.accuracy')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ivory-border dark:divide-slate-800">
                {leaders.map((u) => (
                  <tr
                    key={u._id}
                    className="hover:bg-emerald-soft/40 dark:hover:bg-slate-800/60 transition"
                  >
                    <td className="py-3 px-4 font-extrabold">
                      {u.rank <= 3 ? (
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs ${
                            u.rank === 1
                              ? 'bg-gold-royal text-emerald-deep'
                              : u.rank === 2
                              ? 'bg-slate-200 text-slate-800'
                              : 'bg-amber-700/20 text-amber-800 dark:text-amber-300'
                          }`}
                        >
                          <Medal className="w-3.5 h-3.5" /> #{u.rank}
                        </span>
                      ) : (
                        <span className="text-slate-500">#{u.rank}</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <IslamicAvatar type={u.avatar} size={38} />
                        <div>
                          <div className="font-bold text-slate-900 dark:text-white">
                            {u.fullName}
                          </div>
                          <div className="text-xs text-slate-500">@{u.username}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">{u.city}</td>
                    <td className="py-3 px-4">{u.ageGroup}</td>
                    <td className="py-3 px-4 text-end font-extrabold text-emerald-deep dark:text-gold-light">
                      {u.weeklyXP} XP
                    </td>
                    <td className="py-3 px-4 text-end font-semibold">{u.accuracy}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {pastWinners.length > 0 && (
        <div className="rounded-2xl bg-white dark:bg-slate-dark gold-border-card p-6 shadow-sm space-y-4">
          <h2 className="text-lg font-extrabold text-emerald-deep dark:text-gold-light flex items-center gap-2">
            <Crown className="w-5 h-5 text-gold-royal" />
            <span>{t('leaderboard.pastWinners')}</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {pastWinners.map((w) => (
              <div
                key={w._id}
                className="flex items-center gap-3 p-3 rounded-xl bg-ivory-warm dark:bg-slate-800 border border-gold-royal/30"
              >
                <IslamicAvatar type={w.avatar} size={42} />
                <div className="min-w-0">
                  <div className="font-bold text-sm truncate">{w.fullName}</div>
                  <div className="text-xs text-slate-500 truncate">
                    {w.city} • {w.weeklyXP} XP
                  </div>
                  <div className="text-[11px] text-gold-dark dark:text-gold-royal font-semibold">
                    {w.weekLabel}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default LeaderboardPage;
