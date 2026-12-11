import type { NextFunction, Request, RequestHandler, Response } from 'express';

/**
 * Wraps an async Express handler or middleware so rejected promises
 * are forwarded cleanly to Express's central errorHandler.
 */
export function asyncHandler<Req extends Request = Request>(
  fn: (req: Req, res: Response, next: NextFunction) => Promise<unknown> | unknown
): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(fn(req as Req, res, next)).catch(next);
  };
}
