import { cloudinary } from '../config/cloudinary.js';

const testUpload = async () => {
  try {
    const result = await cloudinary.uploader.upload(
      'data:text/plain;base64,SGVsbG8gQXBwbGlx',
      {
        resource_type: 'raw',
        folder: 'applytrack/test',
        public_id: `test_${Date.now()}.txt`,
      },
    );

    console.log('Cloudinary test upload successful:', {
      publicId: result.public_id,
      resourceType: result.resource_type,
      format: result.format,
    });

  } catch (error) {
    console.error('Cloudinary test failed:', error);
    console.error('Response:', error.response);
  }
};

testUpload();