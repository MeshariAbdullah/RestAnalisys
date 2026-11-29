import type { Request, Response, NextFunction } from "express";

interface Window {
  count: number;
  resetAt: number;
}

const store = new Map<string, Window>();

setInterval(() => {
  const now = Date.now();
  for (const [key, win] of store) {
    if (win.resetAt <= now) store.delete(key);
  }
}, 60_000);

export function rateLimit(opts: {
  windowMs: number;
  max: number;
  keyPrefix?: string;
}) {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip =
      (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() ??
      req.socket.remoteAddress ??
      "unknown";
    const key = `${opts.keyPrefix ?? "rl"}:${ip}`;
    const now = Date.now();

    let win = store.get(key);
    if (!win || win.resetAt <= now) {
      win = { count: 0, resetAt: now + opts.windowMs };
      store.set(key, win);
    }

    win.count++;

    res.setHeader("X-RateLimit-Limit", opts.max);
    res.setHeader("X-RateLimit-Remaining", Math.max(0, opts.max - win.count));
    res.setHeader("X-RateLimit-Reset", Math.ceil(win.resetAt / 1000));

    if (win.count > opts.max) {
      return res.status(429).json({
        error: "Too many requests, please try again later",
        retryAfterMs: win.resetAt - now,
      });
    }

    next();
  };
}
