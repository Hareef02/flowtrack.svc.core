import { Pool, QueryResult, QueryResultRow } from 'pg';
import { env } from './env';

export const pool = new Pool({
	connectionString: env.databaseUrl 
});

export async function query<T = QueryResultRow>(
	text: string,
	params: unknown[] = []
): Promise<QueryResult<T & QueryResultRow>> {
	return pool.query<T & QueryResultRow>(text, params);
}

export async function verifyDatabaseConnection(): Promise<void> {
	await pool.query('SELECT 1');
}
