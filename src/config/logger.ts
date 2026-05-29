const serviceName = 'flowtrack.svc.core';

const colors = {
	blue: '\x1b[94m',
	green: '\x1b[32m',
	red: '\x1b[31m',
	reset: '\x1b[0m'
};

type LogLevel = 'info' | 'error';

function write(level: LogLevel, message: string, error?: unknown): void {
	const timestamp = new Date().toISOString();
	const color = level === 'error' ? colors.red : colors.green;
	const line = `${colors.blue}${timestamp} [${serviceName}] ${color}${level}: ${colors.blue}${message}${colors.reset}`;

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
