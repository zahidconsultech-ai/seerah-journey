import React, { useState } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import { useTranslation } from 'react-i18next';
import { X, ChevronLeft, ChevronRight, ZoomIn, ZoomOut, Download, Loader2 } from 'lucide-react';
import { resolveAssetUrl } from '../services/api';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString();

const PdfReaderModal = ({ book, onClose }) => {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'ur' ? 'ur' : 'en';
  const [numPages, setNumPages] = useState(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [scale, setScale] = useState(1.0);
  const [loadError, setLoadError] = useState('');

  if (!book) return null;
  const pdfUrl = resolveAssetUrl(book.fileUrl);

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-2 sm:p-5">
      <div className="bg-white dark:bg-slate-darker w-full max-w-5xl h-[92vh] rounded-2xl border border-gold-royal/40 shadow-2xl flex flex-col overflow-hidden">
        {/* Toolbar */}
        <div className="px-4 py-3 bg-emerald-deep text-white flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <h3 className="font-bold text-base sm:text-lg truncate">
              {book.title?.[lang] || book.title?.en}
            </h3>
            {numPages && (
              <p className="text-xs text-gold-light">
                {t('library.pageOf', { page: pageNumber, total: numPages })}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setScale((s) => Math.max(0.6, Number((s - 0.15).toFixed(2))))}
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20"
              title="Zoom Out"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="text-xs font-bold w-12 text-center">{Math.round(scale * 100)}%</span>
            <button
              type="button"
              onClick={() => setScale((s) => Math.min(2.2, Number((s + 0.15).toFixed(2))))}
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20"
              title="Zoom In"
            >
              <ZoomIn className="w-4 h-4" />
            </button>

            <a
              href={pdfUrl}
              target="_blank"
              rel="noreferrer"
              download
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20"
              title={t('common.download')}
            >
              <Download className="w-4 h-4" />
            </a>

            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-gold-royal text-emerald-deep font-bold text-xs sm:text-sm"
            >
              <X className="w-4 h-4" />
              <span className="hidden sm:inline">{t('library.closeReader')}</span>
            </button>
          </div>
        </div>

        {/* Document Area */}
        <div className="flex-1 overflow-auto bg-slate-100 dark:bg-slate-900 flex justify-center p-4">
          {loadError ? (
            <div className="max-w-md m-auto text-center bg-white dark:bg-slate-dark p-6 rounded-2xl border border-red-200 dark:border-red-900">
              <p className="text-red-600 dark:text-red-400 font-semibold mb-3">{loadError}</p>
              <a
                href={pdfUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-deep text-white font-semibold text-sm"
              >
                <Download className="w-4 h-4" />
                Open PDF Directly
              </a>
            </div>
          ) : (
            <Document
              file={pdfUrl}
              onLoadSuccess={({ numPages: total }) => {
                setNumPages(total);
                setLoadError('');
              }}
              onLoadError={(err) => setLoadError(err.message || 'Could not render PDF inside app.')}
              loading={
                <div className="flex items-center gap-2 text-emerald-deep dark:text-gold-light m-auto py-12">
                  <Loader2 className="w-6 h-6 animate-spin" />
                  <span>{t('common.loading')}</span>
                </div>
              }
            >
              <Page
                pageNumber={pageNumber}
                scale={scale}
                className="shadow-xl rounded-lg overflow-hidden"
                renderTextLayer={true}
                renderAnnotationLayer={true}
              />
            </Document>
          )}
        </div>

        {/* Pagination Footer */}
        {numPages && (
          <div
            dir="ltr"
            className="px-4 py-3 bg-white dark:bg-slate-dark border-t border-ivory-border dark:border-slate-800 flex items-center justify-center gap-4"
          >
            <button
              type="button"
              disabled={pageNumber <= 1}
              onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 text-sm font-semibold"
            >
              <ChevronLeft className="w-4 h-4" /> Prev
            </button>
            <span className="text-sm font-bold text-emerald-deep dark:text-gold-light">
              {pageNumber} / {numPages}
            </span>
            <button
              type="button"
              disabled={pageNumber >= numPages}
              onClick={() => setPageNumber((p) => Math.min(numPages, p + 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 text-sm font-semibold"
            >
              Next <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default PdfReaderModal;
