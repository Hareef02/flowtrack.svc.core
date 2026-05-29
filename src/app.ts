import cors from 'cors';
import express from 'express';
import { ZodError } from 'zod';
import { env } from './config/env';
import { authRouter } from './routes/auth.routes';
import { notificationRouter } from './routes/notification.routes';
import { requestRouter } from './routes/request.routes';
import { workflowRouter } from './routes/workflow.routes';
import { AppError, errorHandler } from './middleware/errorHandler';

export const app = express();

app.disable('x-powered-by');
app.use((_req, res, next) => {
	res.setHeader('X-Content-Type-Options', 'nosniff');
	res.setHeader('X-Frame-Options', 'DENY');
	res.setHeader('Referrer-Policy', 'no-referrer');
	res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
	next();
});
app.use(cors({ origin: env.corsOrigin, methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'], allowedHeaders: ['Content-Type', 'Authorization'] }));
app.use(express.json({ limit: '5mb' }));

app.get('/health', (_req, res) => res.json({ status: 'ok' }));
app.use('/auth', authRouter);
app.use('/workflows', workflowRouter);
app.use('/requests', requestRouter);
app.use('/notifications', notificationRouter);

app.use((error: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
	if (error instanceof ZodError) {
		return next(new AppError(400, error.issues.map((issue) => issue.message).join(', ')));
	}
	return next(error);
});

app.use(errorHandler);
