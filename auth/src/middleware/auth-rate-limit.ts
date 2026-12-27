import { Request, Response, NextFunction } from 'express';

const WINDOW_MS = 15 * 60 * 1000;
const MAX_REQUESTS = 10;
const requests = new Map<string, { count: number; resetAt: number }>();

export const authRateLimit = (req: Request, res: Response, next: NextFunction) => {
  const now = Date.now();
  const key = req.ip || req.socket.remoteAddress || 'unknown';
  let entry = requests.get(key);

  if (!entry || entry.resetAt <= now) {
    entry = { count: 0, resetAt: now + WINDOW_MS };
    requests.set(key, entry);
  }
  entry.count += 1;

  if (requests.size > 5000) {
    for (const [ip, value] of requests.entries()) {
      if (value.resetAt <= now) requests.delete(ip);
    }
  }

  if (entry.count > MAX_REQUESTS) {
    res.status(429).send({ errors: [{ message: 'Too many authentication attempts. Please try again later.' }] });
    return;
  }
  next();
};
