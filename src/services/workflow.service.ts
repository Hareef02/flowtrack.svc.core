import { pool, query } from '../config/db';
import { AppError } from '../middleware/errorHandler';
import { AuthUser, WorkflowStepInput } from '../models/types';
import { auditService } from './audit.service';

export class WorkflowService {
  async create(input: { name: string; description?: string; steps: WorkflowStepInput[] }, user: AuthUser) {
    if (input.steps.length === 0) {
      throw new AppError(400, 'A workflow must include at least one approval step');
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const workflow = await client.query<{ id: string }>(
        `INSERT INTO workflows (name, description, created_by)
         VALUES ($1, $2, $3)
         RETURNING id`,
        [input.name, input.description ?? null, user.id]
      );

      const workflowId = workflow.rows[0].id;
      for (const [index, step] of input.steps.entries()) {
        await client.query(
          `INSERT INTO workflow_steps (workflow_id, step_order, name, approver_role)
           VALUES ($1, $2, $3, $4)`,
          [workflowId, index + 1, step.name, step.approverRole]
        );
      }

      await client.query('COMMIT');
      await auditService.log(user.id, 'WORKFLOW_CREATED', 'Workflow', workflowId, { name: input.name });
      return this.getById(workflowId);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async list() {
    const result = await query(
      `SELECT w.id, w.name, w.description, w.status, w.created_at,
        COALESCE(json_agg(json_build_object(
          'id', s.id,
          'name', s.name,
          'stepOrder', s.step_order,
          'approverRole', s.approver_role
        ) ORDER BY s.step_order) FILTER (WHERE s.id IS NOT NULL), '[]') AS steps
       FROM workflows w
       LEFT JOIN workflow_steps s ON s.workflow_id = w.id
       GROUP BY w.id
       ORDER BY w.created_at DESC`
    );
    return result.rows;
  }

  async getById(id: string) {
    const workflows = await this.list();
    const workflow = workflows.find((item) => item.id === id);
    if (!workflow) {
      throw new AppError(404, 'Workflow not found');
    }
    return workflow;
  }
}

export const workflowService = new WorkflowService();
