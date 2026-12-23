import path from 'node:path';
import { Resume } from '../models/Resume.js';
import { cloudinary } from '../config/cloudinary.js';
import { uploadResumeFile } from './resumeStorageService.js';
import { Application } from '../models/Application.js';
import { ApiError } from '../utils/ApiError.js';

export const createResume = async (file, userId, displayName) => {
  if (!file) {
    throw new Error('Please select a resume file.');
  }

  const safeName = path.basename(file.originalname);

  const extension = path.extname(safeName).toLowerCase();

  const format = extension === '.pdf' ? 'pdf' : 'docx';

  const finalDisplayName =
    displayName?.trim() || path.parse(safeName).name;

  if (!finalDisplayName || finalDisplayName.length > 120) {
    throw new Error('Resume name must be between 1 and 120 characters.');
  }

  const uploadedFile = await uploadResumeFile(file, userId);

  try {
    const resume = await Resume.create({
      userId,
      displayName: finalDisplayName,
      originalName: safeName,
      format,
      mimeType: file.mimetype,
      bytes: uploadedFile.bytes,
      cloudinaryPublicId: uploadedFile.publicId,
      resourceType: uploadedFile.resourceType,
      deliveryType: uploadedFile.deliveryType,
    });

    return resume;
  } catch (error) {
    // Remove the Cloudinary file if MongoDB saving fails.
    await cloudinary.uploader.destroy(uploadedFile.publicId, {
      resource_type: 'raw',
      type: 'authenticated',
    }).catch(() => {});

    throw error;
  }
};

export const listResumes = async (userId) => {
  return Resume.find({ userId }).sort({ createdAt: -1 });
};

export const deleteResume = async (userId, resumeId) => {
  const resume = await Resume.findOne({
    _id: resumeId,
    userId,
  });

  if (!resume) {
    throw new ApiError(
      404,
      'Resume not found',
      'RESUME_NOT_FOUND',
    );
  }

  const isAttached = await Application.exists({
    userId,
    resumeId: resume._id,
  });

  if (isAttached) {
    throw new ApiError(
      409,
      'This resume is attached to an application. Detach it before deleting.',
      'RESUME_IN_USE',
    );
  }

  const result = await cloudinary.uploader.destroy(
    resume.cloudinaryPublicId,
    {
      resource_type: 'raw',
      type: 'authenticated',
    },
  );

  if (result.result !== 'ok' && result.result !== 'not found') {
    throw new ApiError(
      502,
      'Could not delete resume from storage.',
      'RESUME_STORAGE_DELETE_FAILED',
    );
  }

  await Resume.deleteOne({
    _id: resume._id,
    userId,
  });

  return { message: 'Resume deleted successfully' };
};

export const getResumeAccess = async (userId, resumeId) => {
  const resume = await Resume.findOne({
    _id: resumeId,
    userId,
  });

  if (!resume) {
    throw new ApiError(
      404,
      'Resume not found',
      'RESUME_NOT_FOUND',
    );
  }

  const expiresAt = Math.floor(Date.now() / 1000) + 300;

  const accessUrl = cloudinary.utils.private_download_url(
    resume.cloudinaryPublicId,
    resume.format,
    {
      resource_type: 'raw',
      type: 'authenticated',
      expires_at: expiresAt,
    },
  );

  return {
    accessUrl,
    expiresAt,
    format: resume.format,
    originalName: resume.originalName,
  };
};