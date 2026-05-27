import 'dotenv/config';
import { Queue } from 'bullmq';

const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';

function parseRedisUrl(url: string) {
  try {
    const u = new URL(url);
    return { host: u.hostname, port: parseInt(u.port || '6379') };
  } catch {
    return { host: 'localhost', port: 6379 };
  }
}

export const generationQueue = new Queue('generation', {
  connection: parseRedisUrl(redisUrl),
});
