import express from 'express';
import MCQ from '../models/MCQ.js';
import ImportBatch from '../models/ImportBatch.js';
import { protect, adminOnly } from '../middleware/auth.js';

const router = express.Router();

router.use(protect, adminOnly);

// GET /api/import-batches - List all uploaded CSV/XLSX batches with counts
router.get('/', async (_req, res) => {
  try {
    const batches = await ImportBatch.find()
      .populate('chapterId', 'order title')
      .sort({ createdAt: -1 })
      .lean();

    const totalCsvFiles = batches.filter((b) => b.fileType === 'csv').length;
    const totalXlsxFiles = batches.filter((b) => b.fileType === 'xlsx').length;

    res.json({
      totalCsvFiles,
      totalXlsxFiles,
      totalFiles: batches.length,
      batches,
    });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to fetch uploaded file batches' });
  }
});

// PATCH /api/import-batches/:id - Rename an uploaded file record
router.patch('/:id', async (req, res) => {
  try {
    const fileName = String(req.body?.fileName || '').trim();
    if (!fileName) {
      return res.status(400).json({ message: 'File name cannot be empty.' });
    }

    const batch = await ImportBatch.findByIdAndUpdate(
      req.params.id,
      { fileName },
      { new: true, runValidators: true }
    ).populate('chapterId', 'order title');

    if (!batch) {
      return res.status(404).json({ message: 'Import batch not found.' });
    }

    res.json({ batch, message: 'File renamed successfully.' });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to rename file' });
  }
});

// DELETE /api/import-batches/:id - Delete batch record AND all MCQs imported from it
router.delete('/:id', async (req, res) => {
  try {
    const batch = await ImportBatch.findById(req.params.id);
    if (!batch) {
      return res.status(404).json({ message: 'Import batch not found.' });
    }

    const mcqResult = await MCQ.deleteMany({ importBatchId: batch._id });
    await batch.deleteOne();

    res.json({
      deletedBatchId: String(batch._id),
      deletedMcqsCount: mcqResult.deletedCount || 0,
      message: `Deleted "${batch.fileName}" and ${mcqResult.deletedCount || 0} linked MCQ(s).`,
    });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to delete import batch' });
  }
});

export default router;
