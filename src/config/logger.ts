import fs from 'fs';
import path from 'path';

const serviceName = 'flowtrack.svc.core';
const logsDir = path.resolve(process.cwd(), 'logs');

const colors = {
	blue: '\x1b[94m',
	green: '\x1b[32m',
	red: '\x1b[31m',
	reset: '\x1b[0m'
};

type LogLevel = 'info' | 'error';

function ensureLogsDir(): void {
	if (!fs.existsSync(logsDir)) {
		fs.mkdirSync(logsDir, { recursive: true });
	}
}

function writeToFile(level: LogLevel, message: string, error?: unknown): void {
	try {
		ensureLogsDir();
		const timestamp = new Date().toISOString();
		const logDateHour = timestamp.slice(0, 13).replace('T', '-');
		const logFile = path.join(logsDir, `${serviceName}-${level}_${logDateHour}.log`);
		const details = error ? `\n${error instanceof Error ? error.stack ?? error.message : JSON.stringify(error)}` : '';
		fs.appendFileSync(logFile, `${timestamp} [${serviceName}] ${level}: ${message}${details}\n`, 'utf8');
	} catch {
		// File logging must never break the app.
	}
}

function write(level: LogLevel, message: string, error?: unknown): void {
	const timestamp = new Date().toISOString();
	const color = level === 'error' ? colors.red : colors.green;
	const line = `${colors.blue}${timestamp} [${serviceName}] ${color}${level}: ${colors.blue}${message}${colors.reset}`;

	writeToFile(level, message, error);

	if (level === 'error') {
		console.error(line);
		if (error) {
			console.error(error);
		}
		return;
	}

	console.log(line);
}

export const logger = {
	info: (message: string) => write('info', message),
	error: (message: string, error?: unknown) => write('error', message, error)
};
