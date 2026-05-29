import { Request, Response } from 'express';
import { notificationService } from '../services/notification.service';

export class NotificationController {
  async list(req: Request, res: Response) {
    res.json(await notificationService.listForUser(req.user!));
  }

  async markRead(req: Request, res: Response) {
    await notificationService.markRead(req.params.id, req.user!);
    res.status(204).send();
  }
}

export const notificationController = new NotificationController();
