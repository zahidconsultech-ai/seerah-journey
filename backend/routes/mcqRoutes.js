import express from 'express';
import MCQ from '../models/MCQ.js';
import ImportBatch from '../models/ImportBatch.js';
import { protect, adminOnly } from '../middleware/auth.js';

const router = express.Router();

// POST /api/mcqs/bulk-delete - Delete selected MCQs and sync ImportBatch counts
router.post('/bulk-delete', protect, adminOnly, async (req, res) => {
  try {
    const { ids } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ message: 'Please provide an array of MCQ IDs to delete.' });
    }

    const affectedBatchIds = await MCQ.distinct('importBatchId', {
      _id: { $in: ids },
      importBatchId: { $ne: null },
    });

    const result = await MCQ.deleteMany({ _id: { $in: ids } });

    for (const batchId of affectedBatchIds) {
      const remainingCount = await MCQ.countDocuments({ importBatchId: batchId });
      await ImportBatch.findByIdAndUpdate(batchId, { mcqCount: remainingCount });
    }

    res.json({
      deletedCount: result.deletedCount || 0,
      message: `Successfully deleted ${result.deletedCount || 0} MCQ(s).`,
    });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Bulk delete failed' });
  }
});

export default router;
