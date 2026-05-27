import { Request, Response, NextFunction } from 'express';
import redis from '../redis';

export const cacheMiddleware = (ttlSeconds: number) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    const key = `cache:${req.originalUrl}`;
    try {
      const cached = await redis.get(key);
      if (cached) {
        res.json(JSON.parse(cached));
        return;
      }
      const originalJson = res.json.bind(res);
      res.json = (body: any) => {
        redis.setex(key, ttlSeconds, JSON.stringify(body)).catch(() => {});
        return originalJson(body);
      };
      next();
    } catch {
      next();
    }
  };
};

export const invalidateCache = async (pattern: string) => {
  const keys = await redis.keys(`cache:${pattern}*`);
  if (keys.length > 0) {
    await redis.del(...keys);
  }
};
