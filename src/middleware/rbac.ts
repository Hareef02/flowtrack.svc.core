import { NextFunction, Request, Response } from 'express';
import { Role } from '../models/types';
import { AppError } from './errorHandler';

export function authorize(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      throw new AppError(401, 'Authentication required');
    }

    if (!roles.includes(req.user.role)) {
      throw new AppError(403, 'You do not have permission to perform this action');
    }

    next();
  };
}
