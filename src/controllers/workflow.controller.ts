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

export class WorkflowController {
  async create(req: Request, res: Response) {
    const input = workflowSchema.parse(req.body);
    res.status(201).json(await workflowService.create(input, req.user!));
  }

  async list(_req: Request, res: Response) {
    res.json(await workflowService.list());
  }
}

export const workflowController = new WorkflowController();
