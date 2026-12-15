import mongoose from 'mongoose';

const pdfBookSchema = new mongoose.Schema(
  {
    chapterId: { type: mongoose.Schema.Types.ObjectId, ref: 'Chapter', required: true, index: true },
    title: {
      en: { type: String, required: true, trim: true },
      ur: { type: String, required: true, trim: true },
    },
    description: {
      en: { type: String, default: '', trim: true },
      ur: { type: String, default: '', trim: true },
    },
    fileName: { type: String, required: true },
    originalName: { type: String, required: true },
    fileUrl: { type: String, required: true },
    fileSize: { type: Number, default: 0 },
    pageCount: { type: Number, default: 0 },
    extractedTextLength: { type: Number, default: 0 },
    aiMcqsGeneratedCount: { type: Number, default: 0 },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

export default mongoose.model('PdfBook', pdfBookSchema);
