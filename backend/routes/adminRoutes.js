import express from 'express';
import path from 'path';
import { Readable } from 'stream';
import csvParser from 'csv-parser';
import XLSX from 'xlsx';
import User from '../models/User.js';
import Chapter from '../models/Chapter.js';
import MCQ from '../models/MCQ.js';
import PdfBook from '../models/PdfBook.js';
import PdfFile from '../models/PdfFile.js';
import ImportBatch from '../models/ImportBatch.js';
import WeeklyWinner from '../models/WeeklyWinner.js';
import { protect, adminOnly } from '../middleware/auth.js';
import { uploadPdf, uploadSpreadsheet } from '../middleware/upload.js';
import { extractTextFromPdfBuffer, chunkText } from '../services/pdfService.js';
import { generateBilingualMcqsFromChunk } from '../services/geminiService.js';

const router = express.Router();

// Protect all admin routes
router.use(protect, adminOnly);

// ==================== 1. USERS & ANALYTICS ====================

router.get('/users', async (req, res) => {
  try {
    const { search = '', ageGroup = 'all', city = '' } = req.query;
    const filter = { role: 'user' };

    if (ageGroup && ageGroup !== 'all') {
      filter.ageGroup = ageGroup;
    }
    if (city.trim()) {
      filter.city = { $regex: city.trim(), $options: 'i' };
    }
    if (search.trim()) {
      const rx = new RegExp(search.trim(), 'i');
      filter.$or = [
        { fullName: rx },
        { username: rx },
        { phoneNumber: rx },
        { city: rx },
        { schoolOrMadrasa: rx },
      ];
    }

    const users = await User.find(filter)
      .select('-password')
      .sort({ totalXP: -1, createdAt: -1 })
      .lean();

    const formatted = users.map((u) => {
      const total = (u.correctAnswers || 0) + (u.wrongAnswers || 0);
      return {
        ...u,
        accuracy: total > 0 ? Math.round((u.correctAnswers / total) * 100) : 0,
      };
    });

    res.json({ users: formatted });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to fetch users' });
  }
});

router.get('/users/export-csv', async (_req, res) => {
  try {
    const users = await User.find({ role: 'user' })
      .select('-password')
      .sort({ totalXP: -1 })
      .lean();

    const escapeCsv = (val) => {
      const str = String(val ?? '').replace(/"/g, '""');
      return `"${str}"`;
    };

    const headers = [
      'Full Name',
      'Username',
      'Phone Number',
      'Age Group',
      'City',
      'School or Madrasa',
      'Preferred Language',
      'Avatar',
      'Total XP',
      'Weekly XP',
      'Correct Answers',
      'Wrong Answers',
      'Accuracy %',
      'Streak Days',
      'Joined Date',
    ];

    const rows = users.map((u) => {
      const total = (u.correctAnswers || 0) + (u.wrongAnswers || 0);
      const accuracy = total > 0 ? Math.round((u.correctAnswers / total) * 100) : 0;
      return [
        u.fullName,
        u.username,
        u.phoneNumber,
        u.ageGroup,
        u.city,
        u.schoolOrMadrasa || '',
        u.preferredLanguage,
        u.avatar,
        u.totalXP,
        u.weeklyXP,
        u.correctAnswers,
        u.wrongAnswers,
        `${accuracy}%`,
        u.streakDays,
        new Date(u.createdAt).toISOString().slice(0, 10),
      ]
        .map(escapeCsv)
        .join(',');
    });

    const csvContent = '\uFEFF' + [headers.map(escapeCsv).join(','), ...rows].join('\r\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="seerah-youth-users.csv"');
    res.send(csvContent);
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to export users CSV' });
  }
});

router.get('/analytics', async (_req, res) => {
  try {
    const [
      totalUsers,
      totalChapters,
      publishedMcqs,
      draftMcqs,
      totalBooks,
      ageGroupAgg,
      cityAgg,
    ] = await Promise.all([
      User.countDocuments({ role: 'user' }),
      Chapter.countDocuments(),
      MCQ.countDocuments({ status: 'published' }),
      MCQ.countDocuments({ status: 'draft' }),
      PdfBook.countDocuments(),
      User.aggregate([
        { $match: { role: 'user' } },
        { $group: { _id: '$ageGroup', count: { $sum: 1 }, avgXP: { $avg: '$totalXP' } } },
      ]),
      User.aggregate([
        { $match: { role: 'user' } },
        { $group: { _id: '$city', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 5 },
      ]),
    ]);

    res.json({
      totalUsers,
      totalChapters,
      publishedMcqs,
      draftMcqs,
      totalBooks,
      ageGroupStats: ageGroupAgg,
      topCities: cityAgg,
    });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to load analytics' });
  }
});

// ==================== 2. WEEKLY WINNER MANAGEMENT ====================

router.get('/leaderboard', async (req, res) => {
  try {
    const { ageGroup } = req.query;
    const filter = { role: 'user' };
    if (ageGroup && ageGroup !== 'all') {
      filter.ageGroup = ageGroup;
    }

    const topUsers = await User.find(filter)
      .select('fullName username phoneNumber city ageGroup avatar totalXP weeklyXP correctAnswers wrongAnswers streakDays')
      .sort({ weeklyXP: -1, totalXP: -1 })
      .limit(10)
      .lean();

    const leaders = topUsers.map((u, idx) => {
      const total = (u.correctAnswers || 0) + (u.wrongAnswers || 0);
      return {
        ...u,
        rank: idx + 1,
        accuracy: total > 0 ? Math.round((u.correctAnswers / total) * 100) : 0,
      };
    });

    const activeWinner = await WeeklyWinner.findOne({ isActiveBanner: true })
      .sort({ createdAt: -1 })
      .lean();
    const history = await WeeklyWinner.find().sort({ createdAt: -1 }).limit(20).lean();

    res.json({ leaders, activeWinner, history });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to fetch admin leaderboard' });
  }
});

router.post('/announce-winner', async (req, res) => {
  try {
    const { userId, weekLabel } = req.body;
    let targetUser;

    if (userId) {
      targetUser = await User.findById(userId);
    } else {
      targetUser = await User.findOne({ role: 'user' }).sort({ weeklyXP: -1, totalXP: -1 });
    }

    if (!targetUser) {
      return res.status(404).json({ message: 'No eligible student user found to announce.' });
    }

    const total = (targetUser.correctAnswers || 0) + (targetUser.wrongAnswers || 0);
    const accuracy = total > 0 ? Math.round((targetUser.correctAnswers / total) * 100) : 0;

    await WeeklyWinner.updateMany({ isActiveBanner: true }, { isActiveBanner: false });

    const label =
      (weekLabel || '').trim() ||
      `Week of ${new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;

    const winner = await WeeklyWinner.create({
      userId: targetUser._id,
      fullName: targetUser.fullName,
      username: targetUser.username,
      city: targetUser.city,
      ageGroup: targetUser.ageGroup,
      avatar: targetUser.avatar,
      weeklyXP: targetUser.weeklyXP,
      accuracy,
      weekLabel: label,
      announcedBy: req.user._id,
      isActiveBanner: true,
    });

    res.status(201).json({ winner });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to announce weekly winner' });
  }
});

router.post('/reset-weekly-xp', async (_req, res) => {
  try {
    const result = await User.updateMany({ role: 'user' }, { $set: { weeklyXP: 0 } });
    res.json({
      message: 'Weekly XP has been reset for all students.',
      modifiedCount: result.modifiedCount,
    });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to reset weekly XP' });
  }
});

// ==================== 3. PDF LIBRARY + AI AUTO-MCQ GENERATOR ====================

router.post('/books', uploadPdf.single('pdf'), async (req, res) => {
  try {
    if (!req.file || !req.file.buffer) {
      return res.status(400).json({ message: 'Please upload a PDF file.' });
    }

    const { chapterId, titleEn, titleUr, descriptionEn, descriptionUr } = req.body;
    if (!chapterId || !titleEn || !titleUr) {
      return res
        .status(400)
        .json({ message: 'Chapter, English title, and Urdu title are required.' });
    }

    const chapter = await Chapter.findById(chapterId);
    if (!chapter) {
      return res.status(404).json({ message: 'Selected chapter not found.' });
    }

    let extractedLength = 0;
    let pageCount = 0;
    try {
      const parsed = await extractTextFromPdfBuffer(req.file.buffer);
      extractedLength = parsed.text.length;
      pageCount = parsed.numpages;
    } catch {
      // Allow storing PDF even if scanned/image-only
    }

    const safeFileName = `${Date.now()}-${req.file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const book = new PdfBook({
      chapterId: chapter._id,
      title: { en: titleEn.trim(), ur: titleUr.trim() },
      description: {
        en: (descriptionEn || '').trim(),
        ur: (descriptionUr || '').trim(),
      },
      fileName: safeFileName,
      originalName: req.file.originalname,
      fileUrl: '/api/pdfs/pending/download',
      fileSize: req.file.size,
      pageCount,
      extractedTextLength: extractedLength,
      uploadedBy: req.user._id,
    });
    book.fileUrl = `/api/pdfs/${book._id}/download`;

    await PdfFile.create({
      bookId: book._id,
      fileName: safeFileName,
      contentType: req.file.mimetype || 'application/pdf',
      data: req.file.buffer,
    });
    await book.save();

    const populated = await PdfBook.findById(book._id).populate('chapterId', 'order title');
    res.status(201).json({ book: populated });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to upload PDF book' });
  }
});

router.delete('/books/:id', async (req, res) => {
  try {
    const book = await PdfBook.findById(req.params.id);
    if (!book) return res.status(404).json({ message: 'PDF book not found' });

    await PdfFile.deleteOne({ bookId: book._id });
    await book.deleteOne();
    res.json({ message: 'PDF book deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to delete PDF book' });
  }
});

router.post('/books/:id/generate-mcqs', async (req, res) => {
  try {
    const count = Math.min(12, Math.max(2, Number(req.body?.count) || 5));
    const book = await PdfBook.findById(req.params.id).populate('chapterId');
    if (!book) return res.status(404).json({ message: 'PDF book not found' });

    const pdfFile = await PdfFile.findOne({ bookId: book._id });
    if (!pdfFile || !pdfFile.data) {
      return res.status(404).json({
        message:
          'PDF binary is missing in MongoDB for this upload. Please delete and re-upload the PDF, then retry.',
      });
    }

    const { text, numpages } = await extractTextFromPdfBuffer(pdfFile.data);
    if (!text || text.length < 100) {
      return res.status(400).json({
        message:
          'Could not extract sufficient selectable text from this PDF. It may be a scanned image PDF.',
      });
    }

    book.extractedTextLength = text.length;
    book.pageCount = numpages;

    const chunks = chunkText(text, 6000, count > 6 ? 2 : 1);
    const perChunkCount = Math.ceil(count / chunks.length);

    let generated = [];
    let modelUsed = 'gemini-3.5-flash-lite';
    for (const chunk of chunks) {
      const batchResult = await generateBilingualMcqsFromChunk({
        chunkText: chunk,
        chapterTitleEn: book.chapterId?.title?.en || book.title.en,
        chapterTitleUr: book.chapterId?.title?.ur || book.title.ur,
        count: perChunkCount,
      });
      const batch = Array.isArray(batchResult) ? batchResult : batchResult?.mcqs || [];
      if (batchResult?.modelUsed) modelUsed = batchResult.modelUsed;
      generated = generated.concat(batch);
    }

    generated = generated.slice(0, count);

    if (generated.length === 0) {
      return res.status(502).json({
        message:
          'Gemini AI did not return any valid MCQs for this excerpt. Your PDF is safely saved — please retry.',
      });
    }

    const docsToInsert = generated.map((item) => ({
      chapterId: book.chapterId._id,
      question: item.question,
      options: item.options,
      correctIndex: item.correctIndex,
      explanation: item.explanation,
      difficulty: item.difficulty,
      xpValue: item.difficulty === 'hard' ? 30 : item.difficulty === 'easy' ? 15 : 20,
      status: 'draft',
      source: 'ai-pdf',
      sourceBookId: book._id,
    }));

    const createdMcqs = await MCQ.insertMany(docsToInsert);
    book.aiMcqsGeneratedCount += createdMcqs.length;
    await book.save();

    res.status(201).json({
      message: `${createdMcqs.length} bilingual draft MCQs generated (${modelUsed}) for Admin Review Queue.`,
      generatedCount: createdMcqs.length,
      modelUsed,
      mcqs: createdMcqs,
    });
  } catch (err) {
    console.error('[AI MCQ Generation Error]:', err?.message || err);
    const status = err?.status && err.status >= 400 && err.status < 600 ? err.status : 500;
    const rawMsg = String(err?.message || '');
    const friendly =
      rawMsg.trim().startsWith('{') || /503|UNAVAILABLE/i.test(rawMsg)
        ? 'Gemini AI is temporarily experiencing high demand. Your PDF is safely saved in the Library — please click "Retry AI MCQ Generation" in a moment.'
        : rawMsg || 'AI MCQ generation failed. Please try again.';
    res.status(status).json({ message: friendly });
  }
});

// ==================== 4. BULK EXCEL / CSV MCQ IMPORT & TEMPLATE ====================

router.get('/mcqs/template', (req, res) => {
  const format = req.query.format === 'csv' ? 'csv' : 'xlsx';
  const sampleRows = [
    {
      question_en: 'In which city was Prophet Muhammad ﷺ born?',
      question_ur: 'نبی کریم ﷺ کس شہر میں پیدا ہوئے؟',
      option1_en: 'Makkah al-Mukarramah',
      option1_ur: 'مکہ مکرمہ',
      option2_en: 'Madinah al-Munawwarah',
      option2_ur: 'مدینہ منورہ',
      option3_en: 'Taif',
      option3_ur: 'طائف',
      option4_en: 'Jerusalem',
      option4_ur: 'بیت المقدس',
      correct_option: 1,
      explanation_en: 'Prophet Muhammad ﷺ was born in Makkah in the Year of the Elephant (570 CE).',
      explanation_ur: 'آپ ﷺ ۵۷۰ عیسوی (عام الفیل) میں مکہ مکرمہ میں پیدا ہوئے۔',
      difficulty: 'easy',
      status: 'published',
    },
    {
      question_en: 'What title did the people of Makkah give Prophet Muhammad ﷺ for his honesty?',
      question_ur: 'اہلِ مکہ آپ ﷺ کو سچائی اور امانت داری کی وجہ سے کیا لقب دیتے تھے؟',
      option1_en: 'Al-Mansoor',
      option1_ur: 'المنصور',
      option2_en: 'As-Sadiq Al-Amin',
      option2_ur: 'الصادق الامین',
      option3_en: 'Al-Farooq',
      option3_ur: 'الفاروق',
      option4_en: 'Al-Hakim',
      option4_ur: 'الحکیم',
      correct_option: 2,
      explanation_en: 'Even before Prophethood, he was universally trusted as As-Sadiq (Truthful) and Al-Amin (Trustworthy).',
      explanation_ur: 'اعلانِ نبوت سے پہلے بھی آپ ﷺ الصادق (سچے) اور الامین (امانت دار) کے لقب سے مشہور تھے۔',
      difficulty: 'easy',
      status: 'published',
    },
  ];

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(sampleRows);
  XLSX.utils.book_append_sheet(wb, ws, 'MCQs_Template');

  if (format === 'csv') {
    const csv = '\uFEFF' + XLSX.utils.sheet_to_csv(ws);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="seerah-mcq-template.csv"');
    return res.send(csv);
  }

  const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
  res.setHeader('Content-Disposition', 'attachment; filename="seerah-mcq-template.xlsx"');
  res.send(buffer);
});

const parseCsvBuffer = (buffer) =>
  new Promise((resolve, reject) => {
    const rows = [];
    // Decode as UTF-8 and strip BOM so Urdu headers/text parse cleanly
    const utf8Text = buffer.toString('utf8').replace(/^\uFEFF/, '');
    Readable.from(utf8Text)
      .pipe(
        csvParser({
          mapHeaders: ({ header }) =>
            String(header || '')
              .replace(/^\uFEFF/, '')
              .trim()
              .toLowerCase()
              .replace(/[\s-]+/g, '_'),
        })
      )
      .on('data', (row) => rows.push(row))
      .on('end', () => resolve(rows))
      .on('error', (err) => reject(err));
  });

const pickField = (row, candidates) => {
  for (const key of candidates) {
    const val = row[key];
    if (val !== undefined && val !== null && String(val).trim() !== '') {
      return String(val).trim();
    }
  }
  return '';
};

const normalizeHeaderKey = (k) =>
  String(k || '')
    .replace(/^\uFEFF/, '')
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_');

const rowHasAnyContent = (rawRow) =>
  Object.values(rawRow || {}).some((v) => v !== undefined && v !== null && String(v).trim() !== '');

const parseCorrectOptionIndex = (rawVal, opts) => {
  const original = String(rawVal ?? '').trim();
  if (!original) return -1;

  // Normalize Urdu digits -> ASCII digits
  const urduDigitsNormalized = original
    .replace(/۱/g, '1')
    .replace(/۲/g, '2')
    .replace(/۳/g, '3')
    .replace(/۴/g, '4');

  const compact = urduDigitsNormalized
    .toUpperCase()
    .replace(/^(OPTION|OPT|ANSWER|ANS)[\s:._-]*/i, '')
    .replace(/[.)\]]+$/, '')
    .trim();

  if (compact === '0') return 0;
  if (compact === '1' || compact === 'A' || original === 'ا') return 0;
  if (compact === '2' || compact === 'B' || original === 'ب') return 1;
  if (compact === '3' || compact === 'C' || original === 'ج') return 2;
  if (compact === '4' || compact === 'D' || original === 'د') return 3;

  // Fallback: exact text match against any option in English or Urdu
  const lowerOriginal = original.toLowerCase();
  for (let i = 0; i < opts.length; i += 1) {
    if (
      (opts[i].en && opts[i].en.toLowerCase() === lowerOriginal) ||
      (opts[i].ur && opts[i].ur.toLowerCase() === lowerOriginal)
    ) {
      return i;
    }
  }

  return -1;
};

router.post('/mcqs/bulk-import', uploadSpreadsheet.single('file'), async (req, res) => {
  try {
    if (!req.file || !req.file.buffer) {
      return res.status(400).json({
        error: 'No file received. Please select an .xlsx or .csv file.',
        message: 'No file received. Please select an .xlsx or .csv file.',
      });
    }

    const { chapterId, defaultStatus = 'published' } = req.body;
    if (!chapterId) {
      return res.status(400).json({
        error: 'Please select a target chapter for import.',
        message: 'Please select a target chapter for import.',
      });
    }

    const chapter = await Chapter.findById(chapterId);
    if (!chapter) {
      return res.status(404).json({
        error: 'Target chapter not found.',
        message: 'Target chapter not found.',
      });
    }

    const ext = path.extname(req.file.originalname).toLowerCase();
    let rows = [];
    if (ext === '.csv') {
      rows = await parseCsvBuffer(req.file.buffer);
    } else {
      const workbook = XLSX.read(req.file.buffer, { type: 'buffer', codepage: 65001 });
      // Pick the first non-empty sheet in case workbook has multiple sheets
      for (const sheetName of workbook.SheetNames) {
        const sheetRows = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], { defval: '' });
        if (sheetRows.some(rowHasAnyContent)) {
          rows = sheetRows;
          break;
        }
      }
    }

    // Filter out completely blank trailing rows
    const nonEmptyRows = rows
      .map((rawRow, idx) => ({ rawRow, excelRowNumber: idx + 2 }))
      .filter(({ rawRow }) => rowHasAnyContent(rawRow));

    if (nonEmptyRows.length === 0) {
      return res.status(400).json({
        error: 'The uploaded spreadsheet is empty or contains no readable data rows.',
        message: 'The uploaded spreadsheet is empty or contains no readable data rows.',
      });
    }

    const validDocs = [];
    const errors = [];
    const detectedHeaders = new Set();

    nonEmptyRows.forEach(({ rawRow, excelRowNumber }) => {
      const row = {};
      for (const [k, v] of Object.entries(rawRow)) {
        const cleanKey = normalizeHeaderKey(k);
        if (cleanKey) detectedHeaders.add(cleanKey);
        row[cleanKey] = typeof v === 'string' ? v.trim() : v;
      }

      const rawQEn = pickField(row, ['question_en', 'question', 'question_english', 'q_en']);
      const rawQUr = pickField(row, ['question_ur', 'question_urdu', 'q_ur']);
      const qEn = rawQEn || rawQUr;
      const qUr = rawQUr || rawQEn;

      const rawO1En = pickField(row, ['option1_en', 'option_1_en', 'option_a_en', 'option_a', 'option1', 'option_1', 'a']);
      const rawO1Ur = pickField(row, ['option1_ur', 'option_1_ur', 'option_a_ur']);
      const rawO2En = pickField(row, ['option2_en', 'option_2_en', 'option_b_en', 'option_b', 'option2', 'option_2', 'b']);
      const rawO2Ur = pickField(row, ['option2_ur', 'option_2_ur', 'option_b_ur']);
      const rawO3En = pickField(row, ['option3_en', 'option_3_en', 'option_c_en', 'option_c', 'option3', 'option_3', 'c']);
      const rawO3Ur = pickField(row, ['option3_ur', 'option_3_ur', 'option_c_ur']);
      const rawO4En = pickField(row, ['option4_en', 'option_4_en', 'option_d_en', 'option_d', 'option4', 'option_4', 'd']);
      const rawO4Ur = pickField(row, ['option4_ur', 'option_4_ur', 'option_d_ur']);

      const opts = [
        { en: rawO1En || rawO1Ur, ur: rawO1Ur || rawO1En },
        { en: rawO2En || rawO2Ur, ur: rawO2Ur || rawO2En },
        { en: rawO3En || rawO3Ur, ur: rawO3Ur || rawO3En },
        { en: rawO4En || rawO4Ur, ur: rawO4Ur || rawO4En },
      ];

      const rawCorrect = pickField(row, [
        'correct_option',
        'correct_answer',
        'correct',
        'answer',
        'correct_index',
      ]);
      const correctIdx = parseCorrectOptionIndex(rawCorrect, opts);

      const missingParts = [];
      if (!qEn) missingParts.push('question (question_en or question_ur)');
      opts.forEach((o, i) => {
        if (!o.en) missingParts.push(`option ${i + 1}`);
      });
      if (correctIdx < 0 || correctIdx > 3) {
        missingParts.push(
          rawCorrect
            ? `valid correct_option (got "${rawCorrect}")`
            : 'correct_option'
        );
      }

      if (missingParts.length > 0) {
        errors.push(`Row ${excelRowNumber}: Missing/invalid ${missingParts.join(', ')}.`);
        return;
      }

      const rawDiff = pickField(row, ['difficulty', 'level']).toLowerCase();
      const difficulty = ['easy', 'medium', 'hard'].includes(rawDiff) ? rawDiff : 'medium';

      const rawStatus = pickField(row, ['status']).toLowerCase();
      const status = ['draft', 'published'].includes(rawStatus)
        ? rawStatus
        : defaultStatus === 'draft'
        ? 'draft'
        : 'published';

      const rawExpEn = pickField(row, ['explanation_en', 'explanation', 'fact_en']);
      const rawExpUr = pickField(row, ['explanation_ur', 'explanation_urdu', 'fact_ur']);
      const expEn = rawExpEn || rawExpUr || '';
      const expUr = rawExpUr || rawExpEn || '';

      validDocs.push({
        chapterId: chapter._id,
        question: { en: qEn, ur: qUr },
        options: opts,
        correctIndex: correctIdx,
        explanation: { en: expEn, ur: expUr },
        difficulty,
        xpValue: difficulty === 'hard' ? 30 : difficulty === 'easy' ? 15 : 20,
        status,
        source: 'bulk-import',
      });
    });

    if (validDocs.length === 0) {
      const headerList = Array.from(detectedHeaders).slice(0, 14).join(', ') || 'none';
      const msg = `No valid MCQs found (${errors.length} rows skipped). Detected columns: [${headerList}]. First issue: ${
        errors[0] || 'Check template column headers.'
      }`;
      return res.status(400).json({
        error: msg,
        message: msg,
        importedCount: 0,
        skippedCount: errors.length,
        errors: errors.slice(0, 10),
      });
    }

    const fileType = ext === '.csv' ? 'csv' : 'xlsx';
    const importBatch = new ImportBatch({
      fileName: req.file.originalname,
      fileType,
      chapterId: chapter._id,
      mcqCount: 0,
      uploadedBy: req.user?._id || null,
    });

    const docsWithBatch = validDocs.map((doc) => ({
      ...doc,
      importBatchId: importBatch._id,
    }));

    const inserted = await MCQ.insertMany(docsWithBatch, { ordered: false });
    const importedCount = inserted.length;

    importBatch.mcqCount = importedCount;
    await importBatch.save();

    const message =
      errors.length > 0
        ? `Successfully imported ${importedCount} MCQs! (${errors.length} rows skipped.)`
        : `Successfully imported ${importedCount} MCQs!`;

    res.status(201).json({
      importedCount,
      skippedCount: errors.length,
      message,
      errors: errors.slice(0, 10),
      importBatch,
    });
  } catch (err) {
    console.error('[Bulk Import Error]:', err);
    const msg = err?.message || 'Bulk MCQ import failed. Please verify your file format.';
    res.status(400).json({ error: msg, message: msg });
  }
});

// ==================== 5. CHAPTER & MCQ CRUD + REVIEW QUEUE ====================

router.get('/chapters', async (_req, res) => {
  try {
    const chapters = await Chapter.find().sort({ order: 1 }).lean();
    res.json({ chapters });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to fetch chapters' });
  }
});

router.post('/chapters', async (req, res) => {
  try {
    const { order, title, description, period, icon, xpReward, isPublished } = req.body;
    if (!order || !title?.en || !title?.ur || !description?.en || !description?.ur) {
      return res.status(400).json({ message: 'Order, bilingual title, and bilingual description are required.' });
    }
    const chapter = await Chapter.create({
      order: Number(order),
      title,
      description,
      period: period || { en: '', ur: '' },
      icon: icon || 'BookOpen',
      xpReward: Number(xpReward) || 100,
      isPublished: isPublished !== false,
    });
    res.status(201).json({ chapter });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to create chapter' });
  }
});

router.put('/chapters/:id', async (req, res) => {
  try {
    const chapter = await Chapter.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!chapter) return res.status(404).json({ message: 'Chapter not found' });
    res.json({ chapter });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to update chapter' });
  }
});

router.delete('/chapters/:id', async (req, res) => {
  try {
    const chapter = await Chapter.findById(req.params.id);
    if (!chapter) return res.status(404).json({ message: 'Chapter not found' });
    await MCQ.deleteMany({ chapterId: chapter._id });
    await ImportBatch.deleteMany({ chapterId: chapter._id });
    await chapter.deleteOne();
    res.json({ message: 'Chapter and its MCQs deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to delete chapter' });
  }
});

router.get('/mcqs', async (req, res) => {
  try {
    const { chapterId, status, source } = req.query;
    const filter = {};
    if (chapterId && chapterId !== 'all') filter.chapterId = chapterId;
    if (status && status !== 'all') filter.status = status;
    if (source && source !== 'all') filter.source = source;

    const mcqs = await MCQ.find(filter)
      .populate('chapterId', 'order title')
      .populate('sourceBookId', 'title')
      .sort({ status: 1, createdAt: -1 })
      .lean();

    res.json({ mcqs });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to fetch MCQs' });
  }
});

router.post('/mcqs', async (req, res) => {
  try {
    const { chapterId, question, options, correctIndex, explanation, difficulty, status } = req.body;
    const mcq = await MCQ.create({
      chapterId,
      question,
      options,
      correctIndex: Number(correctIndex),
      explanation,
      difficulty: difficulty || 'medium',
      xpValue: difficulty === 'hard' ? 30 : difficulty === 'easy' ? 15 : 20,
      status: status || 'published',
      source: 'manual',
    });
    const populated = await MCQ.findById(mcq._id).populate('chapterId', 'order title');
    res.status(201).json({ mcq: populated });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to create MCQ' });
  }
});

router.put('/mcqs/:id', async (req, res) => {
  try {
    const mcq = await MCQ.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    }).populate('chapterId', 'order title');
    if (!mcq) return res.status(404).json({ message: 'MCQ not found' });
    res.json({ mcq });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to update MCQ' });
  }
});

router.patch('/mcqs/:id/approve', async (req, res) => {
  try {
    const mcq = await MCQ.findByIdAndUpdate(
      req.params.id,
      { status: 'published' },
      { new: true }
    ).populate('chapterId', 'order title');
    if (!mcq) return res.status(404).json({ message: 'MCQ not found' });
    res.json({ mcq });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to approve MCQ' });
  }
});

router.post('/mcqs/approve-bulk', async (req, res) => {
  try {
    const { ids } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ message: 'MCQ IDs array is required.' });
    }
    const result = await MCQ.updateMany(
      { _id: { $in: ids } },
      { $set: { status: 'published' } }
    );
    res.json({ approvedCount: result.modifiedCount });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to bulk approve MCQs' });
  }
});

router.delete('/mcqs/:id', async (req, res) => {
  try {
    const mcq = await MCQ.findByIdAndDelete(req.params.id);
    if (!mcq) return res.status(404).json({ message: 'MCQ not found' });

    if (mcq.importBatchId) {
      const remainingCount = await MCQ.countDocuments({ importBatchId: mcq.importBatchId });
      await ImportBatch.findByIdAndUpdate(mcq.importBatchId, { mcqCount: remainingCount });
    }

    res.json({ message: 'MCQ deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to delete MCQ' });
  }
});

export default router;
