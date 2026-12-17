import mongoose from 'mongoose';

const bilingualText = new mongoose.Schema(
  {
    en: { type: String, required: true, trim: true },
    ur: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const optionalBilingualText = new mongoose.Schema(
  {
    en: { type: String, default: '', trim: true },
    ur: { type: String, default: '', trim: true },
  },
  { _id: false }
);

const mcqSchema = new mongoose.Schema(
  {
    chapterId: { type: mongoose.Schema.Types.ObjectId, ref: 'Chapter', required: true, index: true },
    question: { type: bilingualText, required: true },
    options: {
      type: [bilingualText],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length === 4,
        message: 'Each MCQ must have exactly 4 bilingual options.',
      },
      required: true,
    },
    correctIndex: { type: Number, min: 0, max: 3, required: true },
    explanation: { type: optionalBilingualText, default: () => ({ en: '', ur: '' }) },
    difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium' },
    xpValue: { type: Number, default: 20 },
    status: { type: String, enum: ['published', 'draft'], default: 'published', index: true },
    source: {
      type: String,
      enum: ['manual', 'ai-pdf', 'bulk-import', 'seed'],
      default: 'manual',
    },
    sourceBookId: { type: mongoose.Schema.Types.ObjectId, ref: 'PdfBook', default: null },
    importBatchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ImportBatch',
      default: null,
      index: true,
    },
  },
  { timestamps: true }
);

export default mongoose.model('MCQ', mcqSchema);
