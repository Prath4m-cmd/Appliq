import { Readable } from 'node:stream';
import { cloudinary } from '../config/cloudinary.js';
import { validateResumeFile } from '../utils/validateResumeFile.js';
import path from 'node:path';

const uploadToCloudinary = (file, userId) =>
    new Promise((resolve, reject) => {
        const extension = path.extname(file.originalname).toLowerCase();

        const publicId = `resume_${Date.now()}_${Math.random()
            .toString(36)
            .slice(2, 10)}${extension}`;

        const uploadStream = cloudinary.uploader.upload_stream(
            {
                resource_type: 'raw',
                type: 'authenticated',
                folder: `applytrack/resumes/${userId}`,
                public_id: publicId,
                overwrite: false,
                use_filename: false,
            },
            (error, result) => {
                if (error) {
                    console.error('Cloudinary upload details:', {
                        message: error.message,
                        http_code: error.http_code,
                        name: error.name,
                        responseBody:
                            error.response?.body ?? error.response?.data ?? null,
                        cloudinaryError:
                            error.error?.message ?? null,
                        cloudinaryHeader:
                            error.response?.headers?.['x-cld-error'] ?? null,
                    });

                    return reject(error);
                }

                resolve(result);
            },
        );

        Readable.from(file.buffer).pipe(uploadStream);
    });

export const uploadResumeFile = async (file, userId) => {
    await validateResumeFile(file);

    const result = await uploadToCloudinary(file, userId);

    return {
        publicId: result.public_id,
        resourceType: result.resource_type,
        deliveryType: result.type,
        bytes: result.bytes,
        format: result.format,
    };
};