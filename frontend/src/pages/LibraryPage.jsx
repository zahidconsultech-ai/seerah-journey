import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { BookOpen, FileText, Eye, Loader2 } from 'lucide-react';
import api from '../services/api';
import PdfReaderModal from '../components/PdfReaderModal';

const LibraryPage = () => {
  const { t, i18n } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const lang = i18n.language === 'ur' ? 'ur' : 'en';

  const [chapters, setChapters] = useState([]);
  const [books, setBooks] = useState([]);
  const [selectedChapter, setSelectedChapter] = useState(searchParams.get('chapter') || 'all');
  const [activeBook, setActiveBook] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadLibrary = async () => {
      try {
        const [chRes, bookRes] = await Promise.all([
          api.get('/chapters'),
          api.get('/chapters/library/books'),
        ]);
        setChapters(chRes.data.chapters || []);
        setBooks(bookRes.data.books || []);
      } catch (err) {
        console.error('Failed to load library:', err);
      } finally {
        setLoading(false);
      }
    };
    loadLibrary();
  }, []);

  const filteredBooks =
    selectedChapter === 'all'
      ? books
      : books.filter((b) => String(b.chapterId?._id || b.chapterId) === selectedChapter);

  const handleFilterChange = (val) => {
    setSelectedChapter(val);
    if (val === 'all') {
      setSearchParams({});
    } else {
      setSearchParams({ chapter: val });
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-emerald-deep dark:text-gold-light flex items-center gap-2.5">
            <BookOpen className="w-7 h-7 text-gold-royal" />
            <span>{t('library.title')}</span>
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 mt-1">
            {t('library.subtitle')}
          </p>
        </div>

        <select
          value={selectedChapter}
          onChange={(e) => handleFilterChange(e.target.value)}
          className="px-4 py-2.5 rounded-xl border border-gold-royal/40 bg-white dark:bg-slate-dark text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-deep"
        >
          <option value="all">{t('library.allChapters')}</option>
          {chapters.map((ch) => (
            <option key={ch._id} value={ch._id}>
              {ch.order}. {ch.title?.[lang] || ch.title?.en}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="py-20 flex justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-deep dark:text-gold-royal" />
        </div>
      ) : filteredBooks.length === 0 ? (
        <div className="rounded-3xl bg-white dark:bg-slate-dark gold-border-card p-12 text-center space-y-3">
          <FileText className="w-12 h-12 mx-auto text-gold-royal opacity-80" />
          <p className="text-slate-600 dark:text-slate-300 font-medium">{t('library.noBooks')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredBooks.map((book) => (
            <div
              key={book._id}
              className="rounded-2xl bg-white dark:bg-slate-dark gold-border-card p-5 shadow-islamic flex flex-col justify-between space-y-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="inline-block px-2.5 py-1 rounded-lg bg-emerald-soft dark:bg-slate-800 text-emerald-deep dark:text-gold-light text-xs font-bold">
                    {book.chapterId?.order ? `Ch ${book.chapterId.order} • ` : ''}
                    {book.chapterId?.title?.[lang] || book.chapterId?.title?.en || ''}
                  </span>
                  {book.pageCount > 0 && (
                    <span className="text-xs font-semibold text-slate-500">
                      {book.pageCount} {t('library.pages')}
                    </span>
                  )}
                </div>

                <h3 className="text-lg font-extrabold text-slate-900 dark:text-white mt-3">
                  {book.title?.[lang] || book.title?.en}
                </h3>
                {book.description?.[lang] && (
                  <p className="text-sm text-slate-600 dark:text-slate-300 mt-1.5 line-clamp-3">
                    {book.description[lang]}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => setActiveBook(book)}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-emerald-deep hover:bg-emerald-rich text-white font-bold text-sm shadow transition"
              >
                <Eye className="w-4 h-4" />
                <span>{t('library.openReader')}</span>
              </button>
            </div>
          ))}
        </div>
      )}

      <PdfReaderModal book={activeBook} onClose={() => setActiveBook(null)} />
    </div>
  );
};

export default LibraryPage;
