const required = ['DATABASE_URL', 'JWT_SECRET'] as const;

for (const key of required) {
	if (!process.env[key]) {
		throw new Error(`Missing required environment variable: ${key}`);
	}
}

const parseCorsOrigins = (value?: string) =>
	value
		?.split(',')
		.map((origin) => origin.trim())
		.filter(Boolean) ?? [];

const configuredCorsOrigins = parseCorsOrigins(process.env.CORS_ORIGIN);
const localCorsOrigin = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/;

export const env = {
	port: Number(process.env.PORT ?? 4000),
	databaseUrl: process.env.DATABASE_URL!,
	jwtSecret: process.env.JWT_SECRET!,
	jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '8h',
	jwtIssuer: process.env.JWT_ISSUER ?? 'flowtrack.svc.core',
	jwtAudience: process.env.JWT_AUDIENCE ?? 'flowtrack-web',
	frontendUrl: process.env.FRONTEND_URL ?? 'http://localhost:4200',
	corsOrigin: configuredCorsOrigins.length > 0 ? configuredCorsOrigins : localCorsOrigin,
	smtp: {
		host: process.env.SMTP_HOST,
		port: Number(process.env.SMTP_PORT ?? 587),
		secure: process.env.SMTP_SECURE === 'true',
		user: process.env.SMTP_USER,
		pass: process.env.SMTP_PASS,
		from: process.env.SMTP_FROM ?? process.env.SMTP_USER
	}
};
