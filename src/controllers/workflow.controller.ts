import { Request, Response } from 'express';
import { z } from 'zod';
import { workflowService } from '../services/workflow.service';

const workflowSchema = z.object({
  name: z.string().min(2),
  description: z.string().optional(),
  steps: z.array(
    z.object({
      name: z.string().min(2),
      approverRole: z.enum(['Admin', 'Manager', 'Employee', 'HR'])
    })
  ).min(1)
});

const workflowStatusSchema = z.object({
  status: z.enum(['Active', 'Inactive']),
  reason: z.string().trim().optional()
}).superRefine((value, context) => {
  if (value.status === 'Inactive' && !value.reason) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Reason is required when deactivating workflow',
      path: ['reason']
    });
  }
});

const workflowParamsSchema = z.object({
  id: z.string().uuid()
});

export class WorkflowController {
  async create(req: Request, res: Response) {
    const input = workflowSchema.parse(req.body);
    res.status(201).json(await workflowService.create(input, req.user!));
  }

  async list(_req: Request, res: Response) {
    res.json(await workflowService.list());
  }

  async updateStatus(req: Request, res: Response) {
    const params = workflowParamsSchema.parse(req.params);
    const input = workflowStatusSchema.parse(req.body);
    res.json(await workflowService.updateStatus(params.id, input.status, req.user!, input.reason));
  }

  async history(req: Request, res: Response) {
    const params = workflowParamsSchema.parse(req.params);
    res.json(await workflowService.history(params.id));
  }
}

export const workflowController = new WorkflowController();
