import multer from 'multer';
import path from 'node:path';

const ALLOWED_EXTENSIONS = ['.pdf', '.docx'];

const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

const storage = multer.memoryStorage();

const fileFilter = (_req, file, callback) => {
  const extension = path.extname(file.originalname).toLowerCase();

  const isValid =
    ALLOWED_EXTENSIONS.includes(extension) &&
    ALLOWED_MIME_TYPES.includes(file.mimetype);

  if (!isValid) {
    return callback(
      new Error('Only PDF and DOCX files are allowed.'),
      false,
    );
  }

  callback(null, true);
};

export const resumeUpload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB
    files: 1,
  },
});