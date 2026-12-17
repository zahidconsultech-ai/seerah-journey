import React, { useEffect, useState } from 'react';
import { CheckCircle2, Trash2, Edit3, Save, X, CheckCheck, Loader2 } from 'lucide-react';
import api from '../../services/api';

const AdminReviewQueueTab = ({ refreshSignal }) => {
  const [drafts, setDrafts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);

  const loadDrafts = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/mcqs', { params: { status: 'draft' } });
      setDrafts(data.mcqs || []);
      setSelectedIds([]);
    } catch (err) {
      console.error('Failed to load draft queue:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDrafts();
  }, [refreshSignal]);

  const startEdit = (mcq) => {
    setEditingId(mcq._id);
    setEditForm(JSON.parse(JSON.stringify(mcq)));
  };

  const handleSaveEdit = async () => {
    try {
      await api.put(`/admin/mcqs/${editingId}`, {
        question: editForm.question,
        options: editForm.options,
        correctIndex: Number(editForm.correctIndex),
        explanation: editForm.explanation,
        difficulty: editForm.difficulty,
      });
      setEditingId(null);
      setEditForm(null);
      await loadDrafts();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to save edits');
    }
  };

  const handleApprove = async (id) => {
    try {
      await api.patch(`/admin/mcqs/${id}/approve`);
      await loadDrafts();
    } catch (err) {
      alert(err.response?.data?.message || 'Approval failed');
    }
  };

  const handleApproveSelected = async () => {
    if (!selectedIds.length) return;
    try {
      await api.post('/admin/mcqs/approve-bulk', { ids: selectedIds });
      await loadDrafts();
    } catch (err) {
      alert(err.response?.data?.message || 'Bulk approval failed');
    }
  };

  const handleReject = async (id) => {
    if (!window.confirm('Reject and delete this draft MCQ?')) return;
    try {
      await api.delete(`/admin/mcqs/${id}`);
      await loadDrafts();
    } catch (err) {
      alert(err.response?.data?.message || 'Delete failed');
    }
  };

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-white dark:bg-slate-dark gold-border-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-extrabold text-emerald-deep dark:text-gold-light">
            AI & Draft MCQ Review Queue ({drafts.length})
          </h3>
          <p className="text-xs text-slate-500">
            Verify religious & historical accuracy before publishing to live youth quizzes.
          </p>
        </div>

        {drafts.length > 0 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setSelectedIds(
                  selectedIds.length === drafts.length ? [] : drafts.map((d) => d._id)
                )
              }
              className="px-3 py-2 rounded-xl border border-ivory-border dark:border-slate-700 text-xs font-bold"
            >
              {selectedIds.length === drafts.length ? 'Unselect All' : 'Select All'}
            </button>
            <button
              type="button"
              disabled={!selectedIds.length}
              onClick={handleApproveSelected}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-deep text-white text-xs font-bold disabled:opacity-40"
            >
              <CheckCheck className="w-4 h-4" />
              <span>Approve Selected ({selectedIds.length})</span>
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <div className="py-14 flex justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-emerald-deep" />
        </div>
      ) : drafts.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-slate-dark gold-border-card p-10 text-center text-slate-500">
          No draft MCQs waiting for review. Generate MCQs from a PDF in the PDF & AI tab!
        </div>
      ) : (
        <div className="space-y-4">
          {drafts.map((mcq) => {
            const isEditing = editingId === mcq._id && editForm;
            return (
              <div
                key={mcq._id}
                className="rounded-2xl bg-white dark:bg-slate-dark gold-border-card p-5 space-y-3 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(mcq._id)}
                      onChange={() => toggleSelect(mcq._id)}
                      className="w-4 h-4 accent-emerald-deep"
                    />
                    <span className="px-2.5 py-0.5 rounded-lg bg-amber-100 text-amber-800 text-xs font-bold">
                      {mcq.source} • Ch {mcq.chapterId?.order || '?'}
                    </span>
                    <span className="text-xs font-semibold text-slate-500 uppercase">
                      {mcq.difficulty}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {!isEditing ? (
                      <>
                        <button
                          type="button"
                          onClick={() => startEdit(mcq)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-bold"
                        >
                          <Edit3 className="w-3.5 h-3.5" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleApprove(mcq._id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-deep text-white text-xs font-bold"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Approve & Publish
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReject(mcq._id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-50 text-red-600 text-xs font-bold"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Reject
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={handleSaveEdit}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-deep text-white text-xs font-bold"
                        >
                          <Save className="w-3.5 h-3.5" /> Save
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(null);
                            setEditForm(null);
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border text-xs font-bold"
                        >
                          <X className="w-3.5 h-3.5" /> Cancel
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {isEditing ? (
                  <div className="space-y-3 pt-2">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold mb-1">Question (EN)</label>
                        <input
                          type="text"
                          value={editForm.question.en}
                          onChange={(e) =>
                            setEditForm({
                              ...editForm,
                              question: { ...editForm.question, en: e.target.value },
                            })
                          }
                          className="w-full px-3 py-2 rounded-xl border text-sm bg-ivory-warm dark:bg-slate-darker"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold mb-1">Question (UR)</label>
                        <input
                          type="text"
                          dir="rtl"
                          value={editForm.question.ur}
                          onChange={(e) =>
                            setEditForm({
                              ...editForm,
                              question: { ...editForm.question, ur: e.target.value },
                            })
                          }
                          className="w-full px-3 py-2 rounded-xl border text-sm bg-ivory-warm dark:bg-slate-darker"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      {editForm.options.map((opt, idx) => (
                        <div key={idx} className="grid grid-cols-1 md:grid-cols-2 gap-2 items-center">
                          <div className="flex items-center gap-2">
                            <input
                              type="radio"
                              name={`correct-${mcq._id}`}
                              checked={Number(editForm.correctIndex) === idx}
                              onChange={() => setEditForm({ ...editForm, correctIndex: idx })}
                            />
                            <input
                              type="text"
                              value={opt.en}
                              onChange={(e) => {
                                const nextOpts = [...editForm.options];
                                nextOpts[idx] = { ...nextOpts[idx], en: e.target.value };
                                setEditForm({ ...editForm, options: nextOpts });
                              }}
                              className="w-full px-2.5 py-1.5 rounded-lg border text-sm bg-ivory-warm dark:bg-slate-darker"
                            />
                          </div>
                          <input
                            type="text"
                            dir="rtl"
                            value={opt.ur}
                            onChange={(e) => {
                              const nextOpts = [...editForm.options];
                              nextOpts[idx] = { ...nextOpts[idx], ur: e.target.value };
                              setEditForm({ ...editForm, options: nextOpts });
                            }}
                            className="w-full px-2.5 py-1.5 rounded-lg border text-sm bg-ivory-warm dark:bg-slate-darker"
                          />
                        </div>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold mb-1">Explanation (EN)</label>
                        <textarea
                          rows={2}
                          value={editForm.explanation?.en || ''}
                          onChange={(e) =>
                            setEditForm({
                              ...editForm,
                              explanation: { ...(editForm.explanation || {}), en: e.target.value },
                            })
                          }
                          className="w-full px-3 py-2 rounded-xl border text-sm bg-ivory-warm dark:bg-slate-darker"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold mb-1">Explanation (UR)</label>
                        <textarea
                          rows={2}
                          dir="rtl"
                          value={editForm.explanation?.ur || ''}
                          onChange={(e) =>
                            setEditForm({
                              ...editForm,
                              explanation: { ...(editForm.explanation || {}), ur: e.target.value },
                            })
                          }
                          className="w-full px-3 py-2 rounded-xl border text-sm bg-ivory-warm dark:bg-slate-darker"
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      <p className="font-bold text-sm">{mcq.question.en}</p>
                      <p dir="rtl" className="font-bold text-sm text-emerald-deep dark:text-gold-light">
                        {mcq.question.ur}
                      </p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      {mcq.options.map((opt, idx) => (
                        <div
                          key={idx}
                          className={`p-2 rounded-lg border ${
                            idx === mcq.correctIndex
                              ? 'bg-emerald-soft dark:bg-emerald-950/50 border-emerald-500 font-bold'
                              : 'bg-ivory-warm dark:bg-slate-800 border-ivory-border dark:border-slate-700'
                          }`}
                        >
                          <div>
                            {String.fromCharCode(65 + idx)}. {opt.en}
                          </div>
                          <div dir="rtl" className="text-slate-600 dark:text-slate-300">
                            {opt.ur}
                          </div>
                        </div>
                      ))}
                    </div>
                    {(mcq.explanation?.en || mcq.explanation?.ur) && (
                      <div className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/70 p-2.5 rounded-xl">
                        <strong>Fact:</strong> {mcq.explanation?.en || '—'} |{' '}
                        <span dir="rtl">{mcq.explanation?.ur || '—'}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default AdminReviewQueueTab;
