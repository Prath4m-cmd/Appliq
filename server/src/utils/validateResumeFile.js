import path from 'node:path';
import { fileTypeFromBuffer } from 'file-type';
import yauzl from 'yauzl';

const hasValidDocxStructure = (buffer) =>
  new Promise((resolve, reject) => {
    yauzl.fromBuffer(
      buffer,
      { lazyEntries: true },
      (error, zipFile) => {
        if (error) return reject(error);

        let hasContentTypes = false;
        let hasDocument = false;
        let finished = false;

        const finish = (result) => {
          if (finished) return;
          finished = true;
          zipFile.close();
          resolve(result);
        };

        zipFile.on('error', reject);

        zipFile.on('entry', (entry) => {
          if (entry.fileName === '[Content_Types].xml') {
            hasContentTypes = true;
          }

          if (entry.fileName === 'word/document.xml') {
            hasDocument = true;
          }

          if (hasContentTypes && hasDocument) {
            finish(true);
          } else {
            zipFile.readEntry();
          }
        });

        zipFile.on('end', () => {
          finish(false);
        });

        zipFile.readEntry();
      },
    );
  });

export const validateResumeFile = async (file) => {
  if (!file?.buffer || !file?.originalname) {
    throw new Error('Resume file is missing.');
  }

  const extension = path.extname(file.originalname).toLowerCase();
  const detectedType = await fileTypeFromBuffer(file.buffer);

  if (extension === '.pdf') {
    if (detectedType?.mime !== 'application/pdf') {
      throw new Error('Invalid PDF file contents.');
    }

    return true;
  }

  if (extension === '.docx') {
    const validDocx =
      detectedType?.mime === 'application/zip' &&
      await hasValidDocxStructure(file.buffer);

    if (!validDocx) {
      throw new Error('Invalid DOCX file contents.');
    }

    return true;
  }

  throw new Error('Only PDF and DOCX files are allowed.');
};