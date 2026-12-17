import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Edit3, Save, X, Loader2 } from 'lucide-react';
import api from '../../services/api';

const emptyMcqForm = (chapterId = '') => ({
  chapterId,
  question: { en: '', ur: '' },
  options: [
    { en: '', ur: '' },
    { en: '', ur: '' },
    { en: '', ur: '' },
    { en: '', ur: '' },
  ],
  correctIndex: 0,
  explanation: { en: '', ur: '' },
  difficulty: 'medium',
  status: 'published',
});

const emptyChapterForm = () => ({
  order: 9,
  title: { en: '', ur: '' },
  description: { en: '', ur: '' },
  period: { en: '', ur: '' },
  xpReward: 120,
});

const AdminCrudTab = () => {
  const [chapters, setChapters] = useState([]);
  const [mcqs, setMcqs] = useState([]);
  const [filterChapter, setFilterChapter] = useState('all');
  const [loading, setLoading] = useState(true);

  const [chapterForm, setChapterForm] = useState(emptyChapterForm());
  const [editingChapterId, setEditingChapterId] = useState(null);

  const [mcqForm, setMcqForm] = useState(emptyMcqForm());
  const [editingMcqId, setEditingMcqId] = useState(null);
  const [selectedMcqIds, setSelectedMcqIds] = useState([]);
  const [deletingBulk, setDeletingBulk] = useState(false);
  const [bulkMessage, setBulkMessage] = useState('');

  const loadAll = async () => {
    setLoading(true);
    try {
      const [chRes, mcqRes] = await Promise.all([
        api.get('/admin/chapters'),
        api.get('/admin/mcqs', { params: { chapterId: filterChapter } }),
      ]);
      const chList = chRes.data.chapters || [];
      setChapters(chList);
      setMcqs(mcqRes.data.mcqs || []);
      setSelectedMcqIds([]);
      if (chList.length && !mcqForm.chapterId) {
        setMcqForm((prev) => ({ ...prev, chapterId: chList[0]._id }));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setSelectedMcqIds([]);
    loadAll();
  }, [filterChapter]);

  // Chapter CRUD
  const handleSaveChapter = async (e) => {
    e.preventDefault();
    try {
      if (editingChapterId) {
        await api.put(`/admin/chapters/${editingChapterId}`, chapterForm);
      } else {
        await api.post('/admin/chapters', chapterForm);
      }
      setChapterForm(emptyChapterForm());
      setEditingChapterId(null);
      await loadAll();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to save chapter');
    }
  };

  const handleDeleteChapter = async (id) => {
    if (!window.confirm('Delete this chapter and all its MCQs?')) return;
    await api.delete(`/admin/chapters/${id}`);
    await loadAll();
  };

  // MCQ CRUD
  const handleSaveMcq = async (e) => {
    e.preventDefault();
    try {
      if (editingMcqId) {
        await api.put(`/admin/mcqs/${editingMcqId}`, mcqForm);
      } else {
        await api.post('/admin/mcqs', mcqForm);
      }
      setMcqForm(emptyMcqForm(chapters[0]?._id || ''));
      setEditingMcqId(null);
      await loadAll();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to save MCQ');
    }
  };

  const handleDeleteMcq = async (id) => {
    if (!window.confirm('Delete this MCQ?')) return;
    await api.delete(`/admin/mcqs/${id}`);
    setSelectedMcqIds((prev) => prev.filter((item) => item !== id));
    await loadAll();
  };

  const toggleSelectMcq = (id) => {
    setSelectedMcqIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const allVisibleSelected =
    mcqs.length > 0 && mcqs.every((m) => selectedMcqIds.includes(m._id));

  const toggleSelectAllMcqs = () => {
    if (allVisibleSelected) {
      setSelectedMcqIds([]);
    } else {
      setSelectedMcqIds(mcqs.map((m) => m._id));
    }
  };

  const handleBulkDeleteMcqs = async () => {
    if (selectedMcqIds.length === 0 || deletingBulk) return;
    if (
      !window.confirm(
        `Delete ${selectedMcqIds.length} selected MCQ(s) permanently? This action cannot be undone.`
      )
    ) {
      return;
    }

    setDeletingBulk(true);
    setBulkMessage('');
    try {
      const { data } = await api.post('/mcqs/bulk-delete', { ids: selectedMcqIds });
      setBulkMessage(data.message || `Deleted ${data.deletedCount} MCQ(s).`);
      setSelectedMcqIds([]);
      await loadAll();
    } catch (err) {
      alert(err.response?.data?.message || 'Bulk delete failed');
    } finally {
      setDeletingBulk(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Chapter Form & List */}
      <div className="rounded-2xl bg-white dark:bg-slate-dark gold-border-card p-6 space-y-5">
        <h3 className="text-lg font-extrabold text-emerald-deep dark:text-gold-light">
          {editingChapterId ? 'Edit Seerah Chapter' : 'Add New Seerah Chapter'}
        </h3>
        <form onSubmit={handleSaveChapter} className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input
            type="number"
            required
            placeholder="Order #"
            value={chapterForm.order}
            onChange={(e) => setChapterForm({ ...chapterForm, order: Number(e.target.value) })}
            className="px-3 py-2 rounded-xl border text-sm bg-ivory-warm dark:bg-slate-darker"
          />
          <input
            type="text"
            required
            placeholder="Title (English)"
            value={chapterForm.title.en}
            onChange={(e) =>
              setChapterForm({ ...chapterForm, title: { ...chapterForm.title, en: e.target.value } })
            }
            className="px-3 py-2 rounded-xl border text-sm bg-ivory-warm dark:bg-slate-darker"
          />
          <input
            type="text"
            required
            dir="rtl"
            placeholder="عنوان (اردو)"
            value={chapterForm.title.ur}
            onChange={(e) =>
              setChapterForm({ ...chapterForm, title: { ...chapterForm.title, ur: e.target.value } })
            }
            className="px-3 py-2 rounded-xl border text-sm bg-ivory-warm dark:bg-slate-darker"
          />
          <input
            type="text"
            required
            placeholder="Description (English)"
            value={chapterForm.description.en}
            onChange={(e) =>
              setChapterForm({
                ...chapterForm,
                description: { ...chapterForm.description, en: e.target.value },
              })
            }
            className="px-3 py-2 rounded-xl border text-sm bg-ivory-warm dark:bg-slate-darker md:col-span-1"
          />
          <input
            type="text"
            required
            dir="rtl"
            placeholder="تفصیل (اردو)"
            value={chapterForm.description.ur}
            onChange={(e) =>
              setChapterForm({
                ...chapterForm,
                description: { ...chapterForm.description, ur: e.target.value },
              })
            }
            className="px-3 py-2 rounded-xl border text-sm bg-ivory-warm dark:bg-slate-darker md:col-span-1"
          />
          <div className="flex gap-2">
            <button
              type="submit"
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-deep text-white text-sm font-bold"
            >
              {editingChapterId ? <Save className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              <span>{editingChapterId ? 'Update' : 'Add Chapter'}</span>
            </button>
            {editingChapterId && (
              <button
                type="button"
                onClick={() => {
                  setEditingChapterId(null);
                  setChapterForm(emptyChapterForm());
                }}
                className="px-3 py-2 rounded-xl border text-sm"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {chapters.map((ch) => (
            <div
              key={ch._id}
              className="flex items-center justify-between gap-2 p-3 rounded-xl bg-ivory-warm dark:bg-slate-800 border border-ivory-border dark:border-slate-700"
            >
              <div className="min-w-0">
                <div className="font-bold text-sm truncate">
                  {ch.order}. {ch.title.en}
                </div>
                <div dir="rtl" className="text-xs text-slate-500 truncate">
                  {ch.title.ur}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setEditingChapterId(ch._id);
                    setChapterForm({
                      order: ch.order,
                      title: ch.title,
                      description: ch.description,
                      period: ch.period || { en: '', ur: '' },
                      xpReward: ch.xpReward,
                    });
                  }}
                  className="p-1.5 rounded-lg hover:bg-white dark:hover:bg-slate-700"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteChapter(ch._id)}
                  className="p-1.5 rounded-lg text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Manual MCQ Form */}
      <div className="rounded-2xl bg-white dark:bg-slate-dark gold-border-card p-6 space-y-4">
        <h3 className="text-lg font-extrabold text-emerald-deep dark:text-gold-light">
          {editingMcqId ? 'Edit Bilingual MCQ' : 'Add Manual Bilingual MCQ'}
        </h3>

        <form onSubmit={handleSaveMcq} className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <select
              value={mcqForm.chapterId}
              onChange={(e) => setMcqForm({ ...mcqForm, chapterId: e.target.value })}
              className="px-3 py-2 rounded-xl border text-sm bg-ivory-warm dark:bg-slate-darker"
            >
              {chapters.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.order}. {c.title.en}
                </option>
              ))}
            </select>

            <select
              value={mcqForm.difficulty}
              onChange={(e) => setMcqForm({ ...mcqForm, difficulty: e.target.value })}
              className="px-3 py-2 rounded-xl border text-sm bg-ivory-warm dark:bg-slate-darker"
            >
              <option value="easy">Easy (15 XP)</option>
              <option value="medium">Medium (20 XP)</option>
              <option value="hard">Hard (30 XP)</option>
            </select>

            <select
              value={mcqForm.status}
              onChange={(e) => setMcqForm({ ...mcqForm, status: e.target.value })}
              className="px-3 py-2 rounded-xl border text-sm bg-ivory-warm dark:bg-slate-darker"
            >
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              type="text"
              required
              placeholder="Question (English)"
              value={mcqForm.question.en}
              onChange={(e) =>
                setMcqForm({ ...mcqForm, question: { ...mcqForm.question, en: e.target.value } })
              }
              className="px-3 py-2 rounded-xl border text-sm bg-ivory-warm dark:bg-slate-darker"
            />
            <input
              type="text"
              required
              dir="rtl"
              placeholder="سوال (اردو)"
              value={mcqForm.question.ur}
              onChange={(e) =>
                setMcqForm({ ...mcqForm, question: { ...mcqForm.question, ur: e.target.value } })
              }
              className="px-3 py-2 rounded-xl border text-sm bg-ivory-warm dark:bg-slate-darker"
            />
          </div>

          <div className="space-y-2">
            {mcqForm.options.map((opt, idx) => (
              <div key={idx} className="grid grid-cols-1 md:grid-cols-2 gap-2 items-center">
                <div className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="manual-correct"
                    checked={Number(mcqForm.correctIndex) === idx}
                    onChange={() => setMcqForm({ ...mcqForm, correctIndex: idx })}
                  />
                  <input
                    type="text"
                    required
                    placeholder={`Option ${idx + 1} (EN)`}
                    value={opt.en}
                    onChange={(e) => {
                      const next = [...mcqForm.options];
                      next[idx] = { ...next[idx], en: e.target.value };
                      setMcqForm({ ...mcqForm, options: next });
                    }}
                    className="w-full px-3 py-1.5 rounded-lg border text-sm bg-ivory-warm dark:bg-slate-darker"
                  />
                </div>
                <input
                  type="text"
                  required
                  dir="rtl"
                  placeholder={`آپشن ${idx + 1} (اردو)`}
                  value={opt.ur}
                  onChange={(e) => {
                    const next = [...mcqForm.options];
                    next[idx] = { ...next[idx], ur: e.target.value };
                    setMcqForm({ ...mcqForm, options: next });
                  }}
                  className="w-full px-3 py-1.5 rounded-lg border text-sm bg-ivory-warm dark:bg-slate-darker"
                />
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              type="text"
              required
              placeholder="Learning Fact / Explanation (English)"
              value={mcqForm.explanation.en}
              onChange={(e) =>
                setMcqForm({
                  ...mcqForm,
                  explanation: { ...mcqForm.explanation, en: e.target.value },
                })
              }
              className="px-3 py-2 rounded-xl border text-sm bg-ivory-warm dark:bg-slate-darker"
            />
            <input
              type="text"
              required
              dir="rtl"
              placeholder="وضاحت / سیرت کا سبق (اردو)"
              value={mcqForm.explanation.ur}
              onChange={(e) =>
                setMcqForm({
                  ...mcqForm,
                  explanation: { ...mcqForm.explanation, ur: e.target.value },
                })
              }
              className="px-3 py-2 rounded-xl border text-sm bg-ivory-warm dark:bg-slate-darker"
            />
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-deep text-white font-bold text-sm"
            >
              {editingMcqId ? <Save className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              <span>{editingMcqId ? 'Save MCQ Changes' : 'Create MCQ'}</span>
            </button>
            {editingMcqId && (
              <button
                type="button"
                onClick={() => {
                  setEditingMcqId(null);
                  setMcqForm(emptyMcqForm(chapters[0]?._id || ''));
                }}
                className="px-4 py-2.5 rounded-xl border text-sm font-bold"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      {/* MCQ List */}
      <div className="rounded-2xl bg-white dark:bg-slate-dark gold-border-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-extrabold text-emerald-deep dark:text-gold-light">
            All MCQs ({mcqs.length})
          </h3>
          <select
            value={filterChapter}
            onChange={(e) => setFilterChapter(e.target.value)}
            className="px-3 py-2 rounded-xl border text-sm bg-ivory-warm dark:bg-slate-darker"
          >
            <option value="all">All Chapters</option>
            {chapters.map((c) => (
              <option key={c._id} value={c._id}>
                {c.order}. {c.title.en}
              </option>
            ))}
          </select>
        </div>

        {/* Sticky Bulk Action Bar */}
        {mcqs.length > 0 && (
          <div className="sticky top-16 z-20 flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-emerald-soft/95 dark:bg-slate-800/95 backdrop-blur border border-gold-royal/40 shadow-sm">
            <div className="flex items-center gap-3">
              <label className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={allVisibleSelected}
                  onChange={toggleSelectAllMcqs}
                  className="w-4 h-4 accent-emerald-deep rounded cursor-pointer"
                />
                <span>Select All ({mcqs.length})</span>
              </label>

              <span className="px-2.5 py-0.5 rounded-full bg-white dark:bg-slate-900 border border-gold-royal/40 text-xs font-extrabold text-emerald-deep dark:text-gold-light">
                {selectedMcqIds.length} selected
              </span>
            </div>

            {selectedMcqIds.length > 0 && (
              <button
                type="button"
                disabled={deletingBulk}
                onClick={handleBulkDeleteMcqs}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm font-extrabold shadow transition disabled:opacity-60"
              >
                {deletingBulk ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Trash2 className="w-4 h-4" />
                )}
                <span>
                  {deletingBulk
                    ? 'Deleting...'
                    : `Delete Selected (${selectedMcqIds.length})`}
                </span>
              </button>
            )}
          </div>
        )}

        {bulkMessage && (
          <div className="p-3 rounded-xl bg-emerald-soft dark:bg-emerald-950/50 border border-emerald-400 text-emerald-deep dark:text-emerald-200 text-xs sm:text-sm font-bold">
            {bulkMessage}
          </div>
        )}

        {loading ? (
          <Loader2 className="w-6 h-6 animate-spin mx-auto text-emerald-deep" />
        ) : (
          <div className="space-y-2.5">
            {mcqs.map((m) => {
              const isChecked = selectedMcqIds.includes(m._id);
              return (
                <div
                  key={m._id}
                  className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3.5 rounded-xl border transition ${
                    isChecked
                      ? 'bg-red-50/60 dark:bg-red-950/20 border-red-300 dark:border-red-800'
                      : 'bg-ivory-warm dark:bg-slate-800 border-ivory-border dark:border-slate-700'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggleSelectMcq(m._id)}
                      aria-label={`Select MCQ ${m.question?.en || ''}`}
                      className="mt-1 w-4 h-4 accent-emerald-deep rounded cursor-pointer shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs mb-1">
                        <span className="px-2 py-0.5 rounded bg-emerald-soft text-emerald-deep font-bold">
                          Ch {m.chapterId?.order || '?'}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded font-bold ${
                            m.status === 'published'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {m.status}
                        </span>
                      </div>
                      <div className="font-bold text-sm truncate">{m.question.en}</div>
                      <div dir="rtl" className="text-xs text-slate-500 truncate">
                        {m.question.ur}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingMcqId(m._id);
                        setMcqForm({
                          chapterId: m.chapterId?._id || m.chapterId,
                          question: m.question,
                          options: m.options,
                          correctIndex: m.correctIndex,
                          explanation: m.explanation,
                          difficulty: m.difficulty,
                          status: m.status,
                        });
                        window.scrollTo({ top: 350, behavior: 'smooth' });
                      }}
                      className="p-2 rounded-lg hover:bg-white dark:hover:bg-slate-700"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteMcq(m._id)}
                      className="p-2 rounded-lg text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminCrudTab;
