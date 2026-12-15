import mongoose from 'mongoose';

const bilingualText = new mongoose.Schema(
  {
    en: { type: String, required: true, trim: true },
    ur: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const chapterSchema = new mongoose.Schema(
  {
    order: { type: Number, required: true, unique: true },
    title: { type: bilingualText, required: true },
    description: { type: bilingualText, required: true },
    period: {
      en: { type: String, default: '' },
      ur: { type: String, default: '' },
    },
    icon: { type: String, default: 'BookOpen' },
    xpReward: { type: Number, default: 100 },
    isPublished: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model('Chapter', chapterSchema);
