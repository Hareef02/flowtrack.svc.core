import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { env } from '../config/env';
import { AppError } from './errorHandler';
import { AuthUser, Role } from '../models/types';

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

const tokenUserSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1),
  email: z.string().email(),
  role: z.enum(['Admin', 'Manager', 'Employee', 'HR']),
  description: z.string().nullable().optional(),
  avatarUrl: z.string().nullable().optional()
});

export function authenticate(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;

  if (!header?.startsWith('Bearer ')) {
    throw new AppError(401, 'Missing bearer token');
  }

  try {
    const decoded = jwt.verify(header.slice(7), env.jwtSecret, {
      audience: env.jwtAudience,
      issuer: env.jwtIssuer
    });
    const parsed = tokenUserSchema.parse(decoded);
    req.user = {
      id: parsed.id,
      name: parsed.name,
      email: parsed.email,
      role: parsed.role as Role,
      description: parsed.description,
      avatarUrl: parsed.avatarUrl
    } satisfies AuthUser;
    next();
  } catch {
    throw new AppError(401, 'Invalid or expired token');
  }
}
