import { Request, Response, NextFunction } from 'express';

export function userMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const userEmail = req.headers['x-user-email'] as string;

  if (!userEmail) {
    res.status(401).json({
      error: 'Unauthorized',
      message: 'User email is required in x-user-email header',
    });
    return;
  }

  (req as any).userEmail = userEmail;
  next();
}

