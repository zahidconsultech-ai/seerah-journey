import React, { useEffect, useState, useCallback } from 'react';
import { Search, Download, Users, BookOpen, CheckCircle2, FileWarning, Loader2 } from 'lucide-react';
import api from '../../services/api';
import IslamicAvatar from '../IslamicAvatar';

const AdminUsersTab = () => {
  const [users, setUsers] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [search, setSearch] = useState('');
  const [ageGroup, setAgeGroup] = useState('all');
  const [city, setCity] = useState('');
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [usersRes, statsRes] = await Promise.all([
        api.get('/admin/users', { params: { search, ageGroup, city } }),
        api.get('/admin/analytics'),
      ]);
      setUsers(usersRes.data.users || []);
      setAnalytics(statsRes.data);
    } catch (err) {
      console.error('Admin users load error:', err);
    } finally {
      setLoading(false);
    }
  }, [search, ageGroup, city]);

  useEffect(() => {
    const t = setTimeout(loadData, 250);
    return () => clearTimeout(t);
  }, [loadData]);

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const response = await api.get('/admin/users/export-csv', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'seerah-youth-users.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert(err.response?.data?.message || 'CSV export failed');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Analytics Summary */}
      {analytics && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl bg-white dark:bg-slate-dark gold-border-card p-4">
            <Users className="w-5 h-5 text-emerald-deep dark:text-gold-royal mb-1" />
            <div className="text-xs font-bold text-slate-500">Registered Youth</div>
            <div className="text-2xl font-extrabold">{analytics.totalUsers}</div>
          </div>
          <div className="rounded-2xl bg-white dark:bg-slate-dark gold-border-card p-4">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 mb-1" />
            <div className="text-xs font-bold text-slate-500">Published MCQs</div>
            <div className="text-2xl font-extrabold">{analytics.publishedMcqs}</div>
          </div>
          <div className="rounded-2xl bg-white dark:bg-slate-dark gold-border-card p-4">
            <FileWarning className="w-5 h-5 text-amber-500 mb-1" />
            <div className="text-xs font-bold text-slate-500">AI Draft Queue</div>
            <div className="text-2xl font-extrabold">{analytics.draftMcqs}</div>
          </div>
          <div className="rounded-2xl bg-white dark:bg-slate-dark gold-border-card p-4">
            <BookOpen className="w-5 h-5 text-sky-600 mb-1" />
            <div className="text-xs font-bold text-slate-500">PDF Library Books</div>
            <div className="text-2xl font-extrabold">{analytics.totalBooks}</div>
          </div>
        </div>
      )}

      {/* Search, Filter & CSV Export */}
      <div className="rounded-2xl bg-white dark:bg-slate-dark gold-border-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, username, phone, school..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-ivory-border dark:border-slate-700 bg-ivory-warm dark:bg-slate-darker text-sm"
            />
          </div>

          <select
            value={ageGroup}
            onChange={(e) => setAgeGroup(e.target.value)}
            className="px-3 py-2 rounded-xl border border-ivory-border dark:border-slate-700 bg-ivory-warm dark:bg-slate-darker text-sm font-semibold"
          >
            <option value="all">All Age Groups</option>
            <option value="10-12">10–12 Years</option>
            <option value="13-15">13–15 Years</option>
            <option value="16-18">16–18 Years</option>
          </select>

          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="Filter city..."
            className="w-36 px-3 py-2 rounded-xl border border-ivory-border dark:border-slate-700 bg-ivory-warm dark:bg-slate-darker text-sm"
          />
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={exporting}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-deep hover:bg-emerald-rich text-white font-bold text-sm shadow transition"
        >
          {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
          <span>Export CSV</span>
        </button>
      </div>

      {/* Users Table */}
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
                  <th className="py-3 px-4 text-start">Student</th>
                  <th className="py-3 px-4 text-start">Phone</th>
                  <th className="py-3 px-4 text-start">Age Group</th>
                  <th className="py-3 px-4 text-start">City</th>
                  <th className="py-3 px-4 text-end">Total XP</th>
                  <th className="py-3 px-4 text-end">Weekly XP</th>
                  <th className="py-3 px-4 text-end">Accuracy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ivory-border dark:divide-slate-800">
                {users.map((u) => (
                  <tr key={u._id} className="hover:bg-emerald-soft/40 dark:hover:bg-slate-800/50">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <IslamicAvatar type={u.avatar} size={34} />
                        <div>
                          <div className="font-bold">{u.fullName}</div>
                          <div className="text-xs text-slate-500">
                            @{u.username}
                            {u.schoolOrMadrasa ? ` • ${u.schoolOrMadrasa}` : ''}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs">{u.phoneNumber}</td>
                    <td className="py-3 px-4">{u.ageGroup}</td>
                    <td className="py-3 px-4">{u.city}</td>
                    <td className="py-3 px-4 text-end font-bold">{u.totalXP}</td>
                    <td className="py-3 px-4 text-end font-bold text-emerald-deep dark:text-gold-light">
                      {u.weeklyXP}
                    </td>
                    <td className="py-3 px-4 text-end font-semibold">{u.accuracy}%</td>
                  </tr>
                ))}
                {users.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-500">
                      No matching students found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminUsersTab;
