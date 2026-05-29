import { query } from '../config/db';

export class AuditService {
  async log(userId: string | null, action: string, entityType: string, entityId: string | null, metadata: object = {}) {
    await query(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, metadata)
       VALUES ($1, $2, $3, $4, $5)`,
      [userId, action, entityType, entityId, metadata]
    );
  }
}

export const auditService = new AuditService();
