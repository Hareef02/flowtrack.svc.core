import { Request, Response } from 'express';
import { z } from 'zod';
import { requestService } from '../services/request.service';

const createRequestSchema = z.object({
  workflowId: z.string().uuid(),
  title: z.string().min(2),
  payload: z.record(z.unknown()).optional(),
  submit: z.boolean().optional()
});

const actionSchema = z.object({
  comments: z.string().optional()
});

const updateRequestSchema = z.object({
  title: z.string().min(2),
  payload: z.record(z.unknown()).optional()
});

export class RequestController {
  async create(req: Request, res: Response) {
    const input = createRequestSchema.parse(req.body);
    res.status(201).json(await requestService.create(input, req.user!));
  }

  async list(req: Request, res: Response) {
    res.json(await requestService.list(req.user!, {
      status: req.query.status?.toString(),
      workflowId: req.query.workflowId?.toString()
    }));
  }

  async approve(req: Request, res: Response) {
    const input = actionSchema.parse(req.body);
    res.json(await requestService.approve(req.params.id, req.user!, input.comments));
  }

  async update(req: Request, res: Response) {
    const input = updateRequestSchema.parse(req.body);
    res.json(await requestService.update(req.params.id, input, req.user!));
  }

  async submit(req: Request, res: Response) {
    res.json(await requestService.submit(req.params.id, req.user!));
  }

  async history(req: Request, res: Response) {
    res.json(await requestService.history(req.params.id, req.user!));
  }

  async reject(req: Request, res: Response) {
    const input = actionSchema.parse(req.body);
    res.json(await requestService.reject(req.params.id, req.user!, input.comments));
  }

  async sendBack(req: Request, res: Response) {
    const input = actionSchema.parse(req.body);
    res.json(await requestService.sendBack(req.params.id, req.user!, input.comments));
  }

  async delete(req: Request, res: Response) {
    await requestService.delete(req.params.id, req.user!);
    res.status(204).send();
  }
}

export const requestController = new RequestController();
