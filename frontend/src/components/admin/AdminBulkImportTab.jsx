import React, { useEffect, useState } from 'react';
import { FileSpreadsheet, Download, Upload, Loader2, CheckCircle2 } from 'lucide-react';
import api from '../../services/api';

const AdminBulkImportTab = () => {
  const [chapters, setChapters] = useState([]);
  const [chapterId, setChapterId] = useState('');
  const [defaultStatus, setDefaultStatus] = useState('published');
  const [file, setFile] = useState(null);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/admin/chapters').then((res) => {
      const chs = res.data.chapters || [];
      setChapters(chs);
      if (chs.length) setChapterId(chs[0]._id);
    });
  }, []);

  const handleDownloadTemplate = async (format) => {
    try {
      const response = await api.get(`/admin/mcqs/template?format=${format}`, {
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `seerah-mcq-template.${format}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to download template');
    }
  };

  const handleImport = async (e) => {
    e.preventDefault();
    if (!file) return setError('Please select an .xlsx or .csv file.');
    setError('');
    setResult(null);
    setImporting(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('chapterId', chapterId);
      formData.append('defaultStatus', defaultStatus);

      const { data } = await api.post('/admin/mcqs/bulk-import', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setResult(data);
      setFile(null);
    } catch (err) {
      setError(err.response?.data?.message || 'Bulk import failed');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Template Download */}
      <div className="rounded-2xl bg-white dark:bg-slate-dark gold-border-card p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-extrabold text-emerald-deep dark:text-gold-light flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-gold-royal" />
              <span>Download Bilingual Sample Template</span>
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Includes columns for English & Urdu questions, 4 options, correct_option (1-4), and explanations.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleDownloadTemplate('xlsx')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-deep text-white text-xs sm:text-sm font-bold shadow"
            >
              <Download className="w-4 h-4" />
              <span>Download .XLSX</span>
            </button>
            <button
              type="button"
              onClick={() => handleDownloadTemplate('csv')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-gold-royal text-emerald-deep dark:text-gold-light text-xs sm:text-sm font-bold"
            >
              <Download className="w-4 h-4" />
              <span>Download .CSV</span>
            </button>
          </div>
        </div>
      </div>

      {/* Upload Form */}
      <form
        onSubmit={handleImport}
        className="rounded-2xl bg-white dark:bg-slate-dark gold-border-card p-6 space-y-4"
      >
        <h3 className="text-lg font-extrabold text-emerald-deep dark:text-gold-light">
          Bulk Import MCQs (.xlsx / .csv)
        </h3>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 text-red-700 text-sm font-bold">{error}</div>
        )}

        {result && (
          <div className="p-4 rounded-xl bg-emerald-soft dark:bg-emerald-950/50 border border-emerald-400 space-y-1 text-sm">
            <div className="font-extrabold text-emerald-deep dark:text-emerald-200 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              <span>
                Imported {result.importedCount} MCQs! (Skipped: {result.skippedCount})
              </span>
            </div>
            {result.errors?.length > 0 && (
              <ul className="list-disc pl-5 text-xs text-red-600">
                {result.errors.map((e, idx) => (
                  <li key={idx}>{e}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold mb-1">Target Chapter</label>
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
            <label className="block text-xs font-bold mb-1">Default Status</label>
            <select
              value={defaultStatus}
              onChange={(e) => setDefaultStatus(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-ivory-border dark:border-slate-700 bg-ivory-warm dark:bg-slate-darker text-sm"
            >
              <option value="published">Published (Live Immediately)</option>
              <option value="draft">Draft (Send to Review Queue)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Select Excel / CSV File</label>
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="w-full text-sm file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-emerald-deep file:text-white file:font-bold"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={importing}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gold-royal hover:bg-gold-light text-emerald-deep font-extrabold text-sm shadow transition"
        >
          {importing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
          <span>Import MCQs Now</span>
        </button>
      </form>
    </div>
  );
};

export default AdminBulkImportTab;
