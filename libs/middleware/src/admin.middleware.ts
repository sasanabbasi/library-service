import { Request, Response, NextFunction } from 'express';

const ADMIN_EMAIL = process.env['ADMIN_EMAIL'] || 'admin@dummy-library.com';

export function adminMiddleware(req: Request, res: Response, next: NextFunction) {
  const userEmail = req.headers['x-user-email'] as string;

  if (!userEmail) {
    res.status(401).json({
      error: 'Unauthorized',
      message: 'User email is required in x-user-email header',
    });
    return;
  }

  if (userEmail !== ADMIN_EMAIL) {
    res.status(403).json({
      error: 'Forbidden',
      message: 'Admin access required',
    });
    return;
  }

  next();
}
