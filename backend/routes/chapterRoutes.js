import express from 'express';
import Chapter from '../models/Chapter.js';
import MCQ from '../models/MCQ.js';
import PdfBook from '../models/PdfBook.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// GET /api/chapters - Journey map chapters with counts
router.get('/', async (_req, res) => {
  try {
    const chapters = await Chapter.find({ isPublished: true }).sort({ order: 1 }).lean();
    const [mcqCounts, bookCounts] = await Promise.all([
      MCQ.aggregate([
        { $match: { status: 'published' } },
        { $group: { _id: '$chapterId', count: { $sum: 1 } } },
      ]),
      PdfBook.aggregate([{ $group: { _id: '$chapterId', count: { $sum: 1 } } }]),
    ]);

    const mcqMap = new Map(mcqCounts.map((c) => [String(c._id), c.count]));
    const bookMap = new Map(bookCounts.map((b) => [String(b._id), b.count]));

    const enriched = chapters.map((ch) => ({
      ...ch,
      mcqCount: mcqMap.get(String(ch._id)) || 0,
      bookCount: bookMap.get(String(ch._id)) || 0,
    }));

    res.json({ chapters: enriched });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to fetch chapters' });
  }
});

// GET /api/chapters/library/books - All PDF books across all chapters (must precede /:id routes)
router.get('/library/books', async (_req, res) => {
  try {
    const books = await PdfBook.find()
      .populate('chapterId', 'order title')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ books });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to fetch library books' });
  }
});

// GET /api/chapters/:id/quiz - Fetch chapter published MCQs (without correctIndex)
router.get('/:id/quiz', protect, async (req, res) => {
  try {
    const chapter = await Chapter.findById(req.params.id).lean();
    if (!chapter) return res.status(404).json({ message: 'Chapter not found' });

    const mcqs = await MCQ.find({ chapterId: chapter._id, status: 'published' })
      .select('-correctIndex -explanation')
      .sort({ createdAt: 1 })
      .lean();

    res.json({ chapter, mcqs });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to load chapter quiz' });
  }
});

// GET /api/chapters/:id/books - PDF books for a specific chapter
router.get('/:id/books', async (req, res) => {
  try {
    const books = await PdfBook.find({ chapterId: req.params.id })
      .sort({ createdAt: -1 })
      .lean();
    res.json({ books });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to fetch chapter books' });
  }
});

export default router;
