import { Request, Response, NextFunction } from "express";

const stores = new Map<string, Map<string, { count: number; resetAt: number }>>();

export function rateLimit(opts: { windowMs: number; maxRequests: number; name: string }) {
  const store = new Map<string, { count: number; resetAt: number }>();
  stores.set(opts.name, store);

  // Cleanup expired entries every minute
  setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of store) {
      if (entry.resetAt <= now) store.delete(key);
    }
  }, 60_000).unref();

  return (req: Request, res: Response, next: NextFunction): void => {
    const key = (req.headers["x-forwarded-for"] as string) ?? req.ip ?? "unknown";
    const now = Date.now();
    const entry = store.get(key);

    if (!entry || entry.resetAt <= now) {
      store.set(key, { count: 1, resetAt: now + opts.windowMs });
      next();
      return;
    }

    entry.count++;
    if (entry.count > opts.maxRequests) {
      const retryAfter = Math.ceil((entry.resetAt - now) / 1000);
      res.set("Retry-After", String(retryAfter));
      res.status(429).json({
        error: "Too many requests",
        retryAfterSeconds: retryAfter,
      });
      return;
    }

    next();
  };
}
