import { Pool } from 'pg';
import { logger } from '../../config/logger';
import { notificationsSchemaSql, notificationsTable } from './db-schema';

export class NotificationsTableRepository {
	constructor(private readonly pool: Pool) {}

	async createTable(): Promise<void> {
		await this.pool.query(notificationsSchemaSql);		
	}
}
