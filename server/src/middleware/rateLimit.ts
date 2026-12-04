import { Request, Response, NextFunction } from "express";

interface RateLimitOptions {
  windowMs?: number;
  maxRequests?: number;
  message?: string;
}

interface RequestRecord {
  timestamps: number[];
}

export function rateLimit(opts: RateLimitOptions = {}) {
  const windowMs = opts.windowMs ?? 15 * 60 * 1000;
  const maxRequests = opts.maxRequests ?? 100;
  const message = opts.message ?? "Too many requests";

  const store = new Map<string, RequestRecord>();

  const cleanup = setInterval(() => {
    const now = Date.now();
    for (const [key, record] of store) {
      record.timestamps = record.timestamps.filter((t) => now - t < windowMs);
      if (record.timestamps.length === 0) store.delete(key);
    }
  }, 60_000);
  cleanup.unref();

  return (req: Request, res: Response, next: NextFunction): void => {
    const key =
      (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() ??
      req.ip ??
      "unknown";
    const now = Date.now();

    let record = store.get(key);
    if (!record) {
      record = { timestamps: [] };
      store.set(key, record);
    }

    record.timestamps = record.timestamps.filter((t) => now - t < windowMs);

    if (record.timestamps.length >= maxRequests) {
      const oldest = record.timestamps[0];
      const retryAfter = Math.ceil((oldest + windowMs - now) / 1000);
      res.set("Retry-After", String(retryAfter));
      res.status(429).json({ error: message, code: "RATE_LIMITED", retryAfter });
      return;
    }

    record.timestamps.push(now);
    next();
  };
}
