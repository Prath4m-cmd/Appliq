
import { redis } from '../config/redis.js';

try {
  await redis.set('applytrack:test', 'connected', { ex: 60 });

  const result = await redis.get('applytrack:test');

  if (result !== 'connected') {
    throw new Error('Redis read/write test failed');
  }

  console.log('Redis connection successful!');
  console.log('Redis read/write test passed.');
} catch (error) {
  console.error('Redis connection failed:', error.message);
  process.exitCode = 1;
}
