import express from 'express';
import PdfFile from '../models/PdfFile.js';

const router = express.Router();

// GET /api/pdfs/:id/download - Stream stored PDF binary directly from MongoDB
router.get('/:id/download', async (req, res) => {
  try {
    const pdfFile = await PdfFile.findOne({ bookId: req.params.id });
    if (!pdfFile || !pdfFile.data) {
      return res.status(404).json({ message: 'PDF file not found' });
    }

    res.setHeader('Content-Type', pdfFile.contentType || 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${pdfFile.fileName}"`);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(pdfFile.data);
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to stream PDF' });
  }
});

export default router;
