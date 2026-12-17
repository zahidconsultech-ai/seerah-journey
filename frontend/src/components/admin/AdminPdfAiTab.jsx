import React, { useEffect, useRef, useState } from 'react';
import {
  Upload,
  Sparkles,
  Trash2,
  FileText,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
} from 'lucide-react';
import api from '../../services/api';

const formatFriendlyError = (err, fallback) => {
  const raw = String(err?.response?.data?.message || err?.message || '').trim();
  if (!raw) return fallback;
  if (raw.startsWith('{') || /"error"\s*:\s*\{/i.test(raw)) {
    if (/503|UNAVAILABLE|high demand/i.test(raw)) {
      return 'Gemini AI is temporarily busy (high demand). Your PDF is safely saved — please click "Retry AI MCQ Generation".';
    }
    if (/429|RESOURCE_EXHAUSTED|rate limit/i.test(raw)) {
      return 'Gemini AI rate limit reached. Please wait a few seconds and click "Retry AI MCQ Generation".';
    }
    return fallback;
  }
  return raw;
};

const AdminPdfAiTab = ({ onMcqsGenerated }) => {
  const [chapters, setChapters] = useState([]);
  const [books, setBooks] = useState([]);
  const [chapterId, setChapterId] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [titleUr, setTitleUr] = useState('');
  const [descriptionEn, setDescriptionEn] = useState('');
  const [descriptionUr, setDescriptionUr] = useState('');
  const [pdfFile, setPdfFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [generatingId, setGeneratingId] = useState(null);
  const [lastFailedBookId, setLastFailedBookId] = useState(null);
  const [mcqCount, setMcqCount] = useState(5);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);

  const loadBooksAndChapters = async () => {
    try {
      const [chRes, bookRes] = await Promise.all([
        api.get('/admin/chapters'),
        api.get('/chapters/library/books'),
      ]);
      const chList = chRes.data.chapters || [];
      setChapters(chList);
      if (chList.length && !chapterId) setChapterId(chList[0]._id);
      setBooks(bookRes.data.books || []);
    } catch (err) {
      console.error('Failed to load PDF tab:', err);
    }
  };

  useEffect(() => {
    loadBooksAndChapters();
  }, []);

  const handleUploadPdf = async (e) => {
    e.preventDefault();
    if (!pdfFile) return setError('Please select a PDF file.');
    setError('');
    setFeedback('');
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append('pdf', pdfFile);
      formData.append('chapterId', chapterId);
      formData.append('titleEn', titleEn);
      formData.append('titleUr', titleUr);
      formData.append('descriptionEn', descriptionEn);
      formData.append('descriptionUr', descriptionUr);

      await api.post('/admin/books', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setTitleEn('');
      setTitleUr('');
      setDescriptionEn('');
      setDescriptionUr('');
      setPdfFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setFeedback('PDF book uploaded and added to the In-App Library!');
      await loadBooksAndChapters();
    } catch (err) {
      setError(formatFriendlyError(err, 'PDF upload failed. Please check the file and try again.'));
    } finally {
      setUploading(false);
    }
  };

  const handleGenerateAiMcqs = async (bookId) => {
    setError('');
    setFeedback('');
    setLastFailedBookId(null);
    setGeneratingId(bookId);
    try {
      const { data } = await api.post(`/admin/books/${bookId}/generate-mcqs`, {
        count: mcqCount,
      });
      setFeedback(data.message);
      await loadBooksAndChapters();
      if (onMcqsGenerated) onMcqsGenerated();
    } catch (err) {
      setLastFailedBookId(bookId);
      setError(
        formatFriendlyError(
          err,
          'Gemini AI could not generate MCQs right now. Your PDF is safely saved — please click Retry.'
        )
      );
    } finally {
      setGeneratingId(null);
    }
  };

  const handleDeleteBook = async (bookId) => {
    if (!window.confirm('Delete this PDF book?')) return;
    try {
      await api.delete(`/admin/books/${bookId}`);
      await loadBooksAndChapters();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete book');
    }
  };

  return (
    <div className="space-y-6">
      {feedback && (
        <div className="p-3.5 rounded-xl bg-emerald-soft dark:bg-emerald-950/50 border border-emerald-400 text-emerald-deep dark:text-emerald-200 text-sm font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}
      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300 text-sm font-bold flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          {lastFailedBookId && (
            <button
              type="button"
              disabled={generatingId === lastFailedBookId}
              onClick={() => handleGenerateAiMcqs(lastFailedBookId)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold transition disabled:opacity-60"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Retry AI MCQ Generation</span>
            </button>
          )}
        </div>
      )}

      {/* Upload PDF Form */}
      <form
        onSubmit={handleUploadPdf}
        className="rounded-2xl bg-white dark:bg-slate-dark gold-border-card p-6 space-y-4 shadow-sm"
      >
        <h3 className="text-lg font-extrabold text-emerald-deep dark:text-gold-light flex items-center gap-2">
          <Upload className="w-5 h-5 text-gold-royal" />
          <span>Upload Chapter PDF Book / Notes</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold mb-1">Assign to Chapter *</label>
            <select
              value={chapterId}
              onChange={(e) => setChapterId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-ivory-border dark:border-slate-700 bg-ivory-warm dark:bg-slate-darker text-sm"
            >
              {chapters.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.order}. {c.title.en}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Select PDF File *</label>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,.pdf"
              onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
              className="w-full text-sm file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-emerald-deep file:text-white file:font-bold"
            />
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Book Title (English) *</label>
            <input
              type="text"
              required
              value={titleEn}
              onChange={(e) => setTitleEn(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-ivory-border dark:border-slate-700 bg-ivory-warm dark:bg-slate-darker text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Book Title (Urdu) *</label>
            <input
              type="text"
              required
              dir="rtl"
              value={titleUr}
              onChange={(e) => setTitleUr(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-ivory-border dark:border-slate-700 bg-ivory-warm dark:bg-slate-darker text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Short Description (English)</label>
            <input
              type="text"
              value={descriptionEn}
              onChange={(e) => setDescriptionEn(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-ivory-border dark:border-slate-700 bg-ivory-warm dark:bg-slate-darker text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Short Description (Urdu)</label>
            <input
              type="text"
              dir="rtl"
              value={descriptionUr}
              onChange={(e) => setDescriptionUr(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-ivory-border dark:border-slate-700 bg-ivory-warm dark:bg-slate-darker text-sm"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={uploading}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-deep hover:bg-emerald-rich text-white font-bold text-sm shadow transition"
        >
          {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
          <span>Upload PDF to Library</span>
        </button>
      </form>

      {/* Uploaded Books + AI Generator */}
      <div className="rounded-2xl bg-white dark:bg-slate-dark gold-border-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-lg font-extrabold text-emerald-deep dark:text-gold-light">
            Uploaded PDFs & Gemini AI MCQ Generator
          </h3>
          <div className="flex items-center gap-2 text-xs font-bold">
            <span>MCQs per run:</span>
            <select
              value={mcqCount}
              onChange={(e) => setMcqCount(Number(e.target.value))}
              className="px-2.5 py-1.5 rounded-lg border border-ivory-border dark:border-slate-700 bg-ivory-warm dark:bg-slate-darker"
            >
              <option value={3}>3 MCQs</option>
              <option value={5}>5 MCQs</option>
              <option value={8}>8 MCQs</option>
              <option value={10}>10 MCQs</option>
            </select>
          </div>
        </div>

        {books.length === 0 ? (
          <p className="text-sm text-slate-500">No PDF books uploaded yet.</p>
        ) : (
          <div className="space-y-3">
            {books.map((book) => (
              <div
                key={book._id}
                className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-4 rounded-xl bg-ivory-warm dark:bg-slate-800 border border-ivory-border dark:border-slate-700"
              >
                <div className="flex items-start gap-3">
                  <FileText className="w-5 h-5 text-emerald-deep dark:text-gold-royal mt-0.5 shrink-0" />
                  <div>
                    <div className="font-bold text-sm">
                      {book.title.en} / {book.title.ur}
                    </div>
                    <div className="text-xs text-slate-500">
                      Chapter {book.chapterId?.order}: {book.chapterId?.title?.en} • {book.pageCount} pages •{' '}
                      {book.extractedTextLength} chars extracted • AI Generated: {book.aiMcqsGeneratedCount}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={generatingId === book._id}
                    onClick={() => handleGenerateAiMcqs(book._id)}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl font-extrabold text-xs shadow transition disabled:opacity-60 ${
                      lastFailedBookId === book._id
                        ? 'bg-amber-500 hover:bg-amber-400 text-slate-900'
                        : 'bg-gold-royal hover:bg-gold-light text-emerald-deep'
                    }`}
                  >
                    {generatingId === book._id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : lastFailedBookId === book._id ? (
                      <RotateCcw className="w-4 h-4" />
                    ) : (
                      <Sparkles className="w-4 h-4" />
                    )}
                    <span>
                      {lastFailedBookId === book._id
                        ? 'Retry AI MCQ Generation'
                        : 'Auto-Generate MCQs'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteBook(book._id)}
                    className="p-2 rounded-xl text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                    title="Delete PDF"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminPdfAiTab;
