import React, { useEffect, useState, useCallback } from 'react';
import { Crown, RotateCcw, Loader2, Trophy, CheckCircle2 } from 'lucide-react';
import api from '../../services/api';
import IslamicAvatar from '../IslamicAvatar';
import WeeklyWinnerBanner from '../WeeklyWinnerBanner';

const AdminWinnerTab = () => {
  const [ageGroup, setAgeGroup] = useState('all');
  const [leaders, setLeaders] = useState([]);
  const [activeWinner, setActiveWinner] = useState(null);
  const [history, setHistory] = useState([]);
  const [weekLabel, setWeekLabel] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  const loadLeaderboard = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/leaderboard', { params: { ageGroup } });
      setLeaders(data.leaders || []);
      setActiveWinner(data.activeWinner || null);
      setHistory(data.history || []);
    } catch (err) {
      console.error('Failed to load admin leaderboard:', err);
    } finally {
      setLoading(false);
    }
  }, [ageGroup]);

  useEffect(() => {
    loadLeaderboard();
  }, [loadLeaderboard]);

  const handleAnnounceWinner = async (userId) => {
    setBusy(true);
    setStatusMsg('');
    try {
      const { data } = await api.post('/admin/announce-winner', { userId, weekLabel });
      setStatusMsg(`Published ${data.winner.fullName} to the global Home Screen Weekly Winner Banner!`);
      setWeekLabel('');
      await loadLeaderboard();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to announce winner');
    } finally {
      setBusy(false);
    }
  };

  const handleResetWeeklyXp = async () => {
    if (!window.confirm('Reset Weekly XP to 0 for all students to start a new week?')) return;
    setBusy(true);
    setStatusMsg('');
    try {
      const { data } = await api.post('/admin/reset-weekly-xp');
      setStatusMsg(data.message);
      await loadLeaderboard();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to reset weekly XP');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <WeeklyWinnerBanner winner={activeWinner} />

      {statusMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-soft dark:bg-emerald-950/50 border border-emerald-400 text-emerald-deep dark:text-emerald-200 text-sm font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{statusMsg}</span>
        </div>
      )}

      {/* Controls */}
      <div className="rounded-2xl bg-white dark:bg-slate-dark gold-border-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {['all', '10-12', '13-15', '16-18'].map((ag) => (
            <button
              key={ag}
              type="button"
              onClick={() => setAgeGroup(ag)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                ageGroup === ag
                  ? 'bg-emerald-deep text-white'
                  : 'bg-ivory-warm dark:bg-slate-800 border border-ivory-border dark:border-slate-700'
              }`}
            >
              {ag === 'all' ? 'Overall Top 10' : `${ag} yrs`}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={weekLabel}
            onChange={(e) => setWeekLabel(e.target.value)}
            placeholder="Week label (optional, e.g. Week 12)"
            className="px-3 py-2 rounded-xl border border-ivory-border dark:border-slate-700 bg-ivory-warm dark:bg-slate-darker text-sm"
          />

          {leaders[0] && (
            <button
              type="button"
              disabled={busy}
              onClick={() => handleAnnounceWinner(leaders[0]._id)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gold-royal hover:bg-gold-light text-emerald-deep font-extrabold text-sm shadow transition"
            >
              <Crown className="w-4 h-4" />
              <span>Announce #1 Winner</span>
            </button>
          )}

          <button
            type="button"
            disabled={busy}
            onClick={handleResetWeeklyXp}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-red-300 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 font-bold text-sm transition"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset Weekly XP</span>
          </button>
        </div>
      </div>

      {/* Top 10 Table */}
      <div className="rounded-2xl bg-white dark:bg-slate-dark gold-border-card overflow-hidden shadow-sm">
        {loading ? (
          <div className="py-12 flex justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-emerald-deep" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-emerald-deep text-white">
                <tr>
                  <th className="py-3 px-4 text-start">Rank</th>
                  <th className="py-3 px-4 text-start">Student</th>
                  <th className="py-3 px-4 text-start">Age / City</th>
                  <th className="py-3 px-4 text-end">Weekly XP</th>
                  <th className="py-3 px-4 text-end">Accuracy</th>
                  <th className="py-3 px-4 text-end">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ivory-border dark:divide-slate-800">
                {leaders.map((u) => (
                  <tr key={u._id}>
                    <td className="py-3 px-4 font-extrabold">#{u.rank}</td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <IslamicAvatar type={u.avatar} size={34} />
                        <div>
                          <div className="font-bold">{u.fullName}</div>
                          <div className="text-xs text-slate-500">{u.phoneNumber}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      {u.ageGroup} yrs • {u.city}
                    </td>
                    <td className="py-3 px-4 text-end font-extrabold text-emerald-deep dark:text-gold-light">
                      {u.weeklyXP} XP
                    </td>
                    <td className="py-3 px-4 text-end">{u.accuracy}%</td>
                    <td className="py-3 px-4 text-end">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleAnnounceWinner(u._id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-gold-royal/20 hover:bg-gold-royal text-emerald-deep dark:text-gold-light hover:text-emerald-deep text-xs font-bold transition"
                      >
                        <Trophy className="w-3.5 h-3.5" />
                        Announce Winner
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* History Log */}
      {history.length > 0 && (
        <div className="rounded-2xl bg-white dark:bg-slate-dark gold-border-card p-5">
          <h3 className="font-extrabold text-base mb-3">Announcement History</h3>
          <div className="space-y-2 text-sm">
            {history.map((item) => (
              <div
                key={item._id}
                className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-ivory-warm dark:bg-slate-800"
              >
                <span className="font-bold">
                  {item.fullName} ({item.city}) — {item.weeklyXP} XP
                </span>
                <span className="text-xs text-slate-500">
                  {item.weekLabel} • {new Date(item.createdAt).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminWinnerTab;
