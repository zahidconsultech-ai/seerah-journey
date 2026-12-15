import mongoose from 'mongoose';

const pdfFileSchema = new mongoose.Schema(
  {
    bookId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PdfBook',
      required: true,
      unique: true,
      index: true,
    },
    fileName: { type: String, required: true },
    contentType: { type: String, default: 'application/pdf' },
    data: { type: Buffer, required: true },
  },
  { timestamps: true }
);

export default mongoose.model('PdfFile', pdfFileSchema);
