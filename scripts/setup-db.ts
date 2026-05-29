import { Pool } from 'pg';
import { logger } from '../src/config/logger';
import { setupDatabase } from '../src/database/setup';

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
	console.error('DATABASE_URL is missing. Set it in .vscode/launch.json or your shell environment first.');
	process.exit(1);
}

async function main(): Promise<void> {
	const pool = new Pool({ connectionString: databaseUrl });

	try {
		await setupDatabase(pool);
		logger.info('Database setup completed successfully');
	} finally {
		await pool.end();
	}
}

main().catch((error: unknown) => {
	console.error(error);
	process.exit(1);
});
