import multer from 'multer';
import path from 'path';

// Use memoryStorage so uploads work cleanly on Vercel's read-only serverless filesystem
const memoryStorage = multer.memoryStorage();

const pdfFileFilter = (_req, file, cb) => {
  if (
    file.mimetype === 'application/pdf' ||
    path.extname(file.originalname).toLowerCase() === '.pdf'
  ) {
    cb(null, true);
  } else {
    cb(new Error('Only PDF files are allowed'), false);
  }
};

export const uploadPdf = multer({
  storage: memoryStorage,
  fileFilter: pdfFileFilter,
  limits: { fileSize: 15 * 1024 * 1024 },
});

const spreadsheetFilter = (_req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (['.xlsx', '.xls', '.csv'].includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error('Only .xlsx, .xls, or .csv files are allowed'), false);
  }
};

export const uploadSpreadsheet = multer({
  storage: memoryStorage,
  fileFilter: spreadsheetFilter,
  limits: { fileSize: 4 * 1024 * 1024 }, // 4 MB cap for Vercel serverless body limits
});
