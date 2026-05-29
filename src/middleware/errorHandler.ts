import { NextFunction, Request, Response } from 'express';

export class AppError extends Error {
	constructor(
		public statusCode: number,
		message: string
	) {
		super(message);
	}
}

export function asyncHandler(fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>) {
	return (req: Request, res: Response, next: NextFunction) => {
		Promise.resolve(fn(req, res, next)).catch(next);
	};
}

export function errorHandler(error: Error, _req: Request, res: Response, _next: NextFunction) {
	if (error instanceof AppError) {
		return res.status(error.statusCode).json({ message: error.message });
	}

	console.error(error);
	return res.status(500).json({ message: 'Unexpected server error' });
}
