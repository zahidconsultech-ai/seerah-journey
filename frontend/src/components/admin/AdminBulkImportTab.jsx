import React, { useEffect, useRef, useState } from 'react';
import {
  FileSpreadsheet,
  Download,
  Upload,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Pencil,
  Trash2,
  Save,
  X,
  FolderOpen,
} from 'lucide-react';
import api from '../../services/api';

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const AdminBulkImportTab = () => {
  const [chapters, setChapters] = useState([]);
  const [chapterId, setChapterId] = useState('');
  const [defaultStatus, setDefaultStatus] = useState('published');
  const [file, setFile] = useState(null);
  const [importing, setImporting] = useState(false);
  const [importStatusText, setImportStatusText] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);

  // Uploaded CSV / XLSX File Manager state
  const [batches, setBatches] = useState([]);
  const [batchCounts, setBatchCounts] = useState({ totalCsvFiles: 0, totalXlsxFiles: 0, totalFiles: 0 });
  const [loadingBatches, setLoadingBatches] = useState(true);
  const [editingBatchId, setEditingBatchId] = useState(null);
  const [renameValue, setRenameValue] = useState('');
  const [batchActionId, setBatchActionId] = useState(null);
  const [batchFeedback, setBatchFeedback] = useState('');

  const loadImportBatches = async () => {
    setLoadingBatches(true);
    try {
      const { data } = await api.get('/import-batches');
      setBatches(data.batches || []);
      setBatchCounts({
        totalCsvFiles: data.totalCsvFiles || 0,
        totalXlsxFiles: data.totalXlsxFiles || 0,
        totalFiles: data.totalFiles || 0,
      });
    } catch (err) {
      console.error('Failed to load import batches:', err);
    } finally {
      setLoadingBatches(false);
    }
  };

  useEffect(() => {
    api.get('/admin/chapters').then((res) => {
      const chs = res.data.chapters || [];
      setChapters(chs);
      if (chs.length) setChapterId(chs[0]._id);
    });
    loadImportBatches();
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

  const uploadWithRetry = async (buildFormData) => {
    try {
      return await api.post('/admin/mcqs/bulk-import', buildFormData());
    } catch (err) {
      const isTransientNetworkError =
        !err.response ||
        err.code === 'ERR_NETWORK' ||
        /ERR_NETWORK_CHANGED|Network Error/i.test(err.message || '');
      if (!isTransientNetworkError) throw err;

      setImportStatusText('Brief network change detected — retrying upload automatically...');
      await wait(1500);
      return await api.post('/admin/mcqs/bulk-import', buildFormData());
    }
  };

  const handleImport = async (e) => {
    e.preventDefault();
    if (importing) return;
    if (!file) return setError('Please select an .xlsx or .csv file.');
    if (!chapterId) return setError('Please select a target chapter.');

    setError('');
    setResult(null);
    setBatchFeedback('');
    setImporting(true);
    setImportStatusText(`Uploading "${file.name}" and importing MCQs into database...`);

    try {
      const buildFormData = () => {
        const fd = new FormData();
        fd.append('file', file);
        fd.append('chapterId', chapterId);
        fd.append('defaultStatus', defaultStatus);
        return fd;
      };

      const { data } = await uploadWithRetry(buildFormData);
      setResult(data);
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      await loadImportBatches();
    } catch (err) {
      const backendMsg =
        err.response?.data?.message ||
        err.response?.data?.error ||
        (err.code === 'ERR_NETWORK'
          ? 'Network connection changed or interrupted. Please check your internet and try again.'
          : err.message) ||
        'Bulk import failed.';
      setError(backendMsg);
    } finally {
      setImporting(false);
      setImportStatusText('');
    }
  };

  const startRename = (batch) => {
    setEditingBatchId(batch._id);
    setRenameValue(batch.fileName);
  };

  const handleSaveRename = async (batchId) => {
    const trimmed = renameValue.trim();
    if (!trimmed) return alert('File name cannot be empty.');
    setBatchActionId(batchId);
    setBatchFeedback('');
    try {
      const { data } = await api.patch(`/import-batches/${batchId}`, { fileName: trimmed });
      setEditingBatchId(null);
      setRenameValue('');
      setBatchFeedback(data.message || 'File renamed successfully.');
      await loadImportBatches();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to rename file');
    } finally {
      setBatchActionId(null);
    }
  };

  const handleDeleteBatch = async (batch) => {
    const count = batch.mcqCount || 0;
    if (
      !window.confirm(
        `Delete "${batch.fileName}" and all ${count} MCQ(s) imported from it?`
      )
    ) {
      return;
    }

    setBatchActionId(batch._id);
    setBatchFeedback('');
    try {
      const { data } = await api.delete(`/import-batches/${batch._id}`);
      setBatchFeedback(
        data.message || `Deleted "${batch.fileName}" and ${data.deletedMcqsCount} MCQs.`
      );
      await loadImportBatches();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete import batch');
    } finally {
      setBatchActionId(null);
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
              Includes UTF-8 columns for English &amp; Urdu questions, 4 options, correct_option (1-4), and explanations.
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

        {importing && (
          <div
            role="status"
            aria-live="polite"
            className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-gold-royal/60 flex items-center gap-3 text-sm font-bold text-emerald-deep dark:text-gold-light"
          >
            <Loader2 className="w-5 h-5 animate-spin text-gold-dark dark:text-gold-royal shrink-0" />
            <span>{importStatusText || 'Importing MCQs... Please wait.'}</span>
          </div>
        )}

        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300 text-sm font-bold flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {result && (
          <div className="p-4 rounded-xl bg-emerald-soft dark:bg-emerald-950/50 border border-emerald-400 space-y-1 text-sm">
            <div className="font-extrabold text-emerald-deep dark:text-emerald-200 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                {result.message ||
                  `Successfully imported ${result.importedCount} MCQs! (Skipped: ${result.skippedCount})`}
              </span>
            </div>
            {result.errors?.length > 0 && (
              <ul className="list-disc pl-5 text-xs text-red-600 dark:text-red-400">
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
              disabled={importing}
              value={chapterId}
              onChange={(e) => setChapterId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-ivory-border dark:border-slate-700 bg-ivory-warm dark:bg-slate-darker text-sm disabled:opacity-60"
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
              disabled={importing}
              value={defaultStatus}
              onChange={(e) => setDefaultStatus(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-ivory-border dark:border-slate-700 bg-ivory-warm dark:bg-slate-darker text-sm disabled:opacity-60"
            >
              <option value="published">Published (Live Immediately)</option>
              <option value="draft">Draft (Send to Review Queue)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Select Excel / CSV File</label>
            <input
              ref={fileInputRef}
              disabled={importing}
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="w-full text-sm file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-emerald-deep file:text-white file:font-bold disabled:opacity-60"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={importing}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gold-royal hover:bg-gold-light text-emerald-deep font-extrabold text-sm shadow transition disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {importing ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Upload className="w-4 h-4" />
          )}
          <span>{importing ? 'Importing MCQs...' : 'Import MCQs Now'}</span>
        </button>
      </form>

      {/* Uploaded CSV / XLSX Files Manager */}
      <div className="rounded-2xl bg-white dark:bg-slate-dark gold-border-card p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h3 className="text-lg font-extrabold text-emerald-deep dark:text-gold-light flex items-center gap-2">
            <FolderOpen className="w-5 h-5 text-gold-royal" />
            <span>Uploaded CSV / XLSX Files ({batchCounts.totalFiles})</span>
          </h3>

          <div className="flex flex-wrap items-center gap-3">
            <div className="px-3.5 py-2 rounded-xl bg-emerald-soft dark:bg-slate-800 border border-emerald-deep/20 dark:border-gold-royal/30 text-xs font-bold">
              CSV Files Uploaded:{' '}
              <span className="text-emerald-deep dark:text-gold-light font-extrabold text-sm">
                {batchCounts.totalCsvFiles}
              </span>
            </div>
            <div className="px-3.5 py-2 rounded-xl bg-amber-50 dark:bg-slate-800 border border-gold-royal/40 text-xs font-bold">
              XLSX Files Uploaded:{' '}
              <span className="text-gold-dark dark:text-gold-royal font-extrabold text-sm">
                {batchCounts.totalXlsxFiles}
              </span>
            </div>
          </div>
        </div>

        {batchFeedback && (
          <div className="p-3 rounded-xl bg-emerald-soft dark:bg-emerald-950/50 border border-emerald-400 text-emerald-deep dark:text-emerald-200 text-xs sm:text-sm font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{batchFeedback}</span>
          </div>
        )}

        {loadingBatches ? (
          <div className="py-10 flex justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-emerald-deep dark:text-gold-royal" />
          </div>
        ) : batches.length === 0 ? (
          <p className="text-sm text-slate-500">
            No CSV or XLSX files uploaded in tracked batches yet.
          </p>
        ) : (
          <div className="space-y-3">
            {batches.map((batch) => {
              const isEditing = editingBatchId === batch._id;
              const isBusy = batchActionId === batch._id;
              return (
                <div
                  key={batch._id}
                  className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-4 rounded-xl bg-ivory-warm dark:bg-slate-800 border border-ivory-border dark:border-slate-700"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    {isEditing ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={renameValue}
                          onChange={(e) => setRenameValue(e.target.value)}
                          className="flex-1 min-w-[200px] px-3 py-1.5 rounded-lg border border-emerald-deep text-sm bg-white dark:bg-slate-darker"
                        />
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleSaveRename(batch._id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-deep text-white text-xs font-bold"
                        >
                          <Save className="w-3.5 h-3.5" /> Save
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingBatchId(null);
                            setRenameValue('');
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border text-xs font-bold"
                        >
                          <X className="w-3.5 h-3.5" /> Cancel
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-extrabold uppercase ${
                            batch.fileType === 'csv'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-900'
                          }`}
                        >
                          .{batch.fileType}
                        </span>
                        <span className="font-bold text-sm truncate">{batch.fileName}</span>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-deep text-gold-light text-[11px] font-bold">
                          {batch.mcqCount} MCQs
                        </span>
                      </div>
                    )}

                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Chapter {batch.chapterId?.order || '?'}:{' '}
                      {batch.chapterId?.title?.en || 'Unknown'} • Uploaded{' '}
                      {new Date(batch.createdAt).toLocaleString()}
                    </div>
                  </div>

                  {!isEditing && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => startRename(batch)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 hover:bg-white dark:hover:bg-slate-700 text-xs font-bold transition"
                        title="Rename File"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Rename</span>
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleDeleteBatch(batch)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 dark:bg-red-950/40 text-red-600 dark:text-red-400 text-xs font-bold transition"
                        title="Delete Entire File & Its MCQs"
                      >
                        {isBusy ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="w-3.5 h-3.5" />
                        )}
                        <span>Delete File</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminBulkImportTab;
