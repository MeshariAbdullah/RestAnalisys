import { Request, Response, NextFunction } from "express";

export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  const start = Date.now();

  res.on("finish", () => {
    const duration = Date.now() - start;
    const level = res.statusCode >= 500 ? "error" : res.statusCode >= 400 ? "warn" : "info";
    const line = `[${level}] ${req.method} ${req.path} ${res.statusCode} ${duration}ms`;
    if (level === "error") console.error(line);
    else console.log(line);
  });

  next();
}
