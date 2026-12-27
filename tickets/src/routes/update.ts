import express, { Request, Response } from 'express';
import { body } from 'express-validator';
import { validateRequest, NotFoundError, requireAuth, NotAuthorizedError } from '@som-tickets/common';
import { Ticket } from '../models/ticket';
import { TicketUpdatedPublisher } from '../events/publishers/ticket-updated-publisher';
import { natsWrapper } from '../nats-wrapper';

const router = express.Router();
const validPrice = (value: unknown) => { const amount = Number(value); return Number.isFinite(amount) && amount > 0 && amount <= 1000000 && Math.round(amount * 100) === amount * 100; };

router.put('/api/tickets/:id', requireAuth, [
  body('title').isString().trim().isLength({ min: 3, max: 80 }).withMessage('Title must be between 3 and 80 characters'),
  body('price').isFloat({ gt: 0, max: 1000000 }).custom(validPrice).withMessage('Price must be a valid amount with at most two decimal places'),
], validateRequest, async (req: Request, res: Response) => {
  const ticket = await Ticket.findById(req.params.id);
  if (!ticket) throw new NotFoundError();
  if (ticket.userId !== req.currentUser!.id) throw new NotAuthorizedError();
  ticket.set({ title: req.body.title, price: Number(req.body.price) });
  await ticket.save();
  await new TicketUpdatedPublisher(natsWrapper.client).publish({
    id: ticket.id!, title: ticket.title, price: ticket.price, userId: ticket.userId,
  });
  res.send(ticket);
});

export { router as updateTicketRouter };
