import express, { Request, Response } from 'express';
import { body } from 'express-validator';
import { requireAuth, validateRequest } from '@som-tickets/common';
import { Ticket } from '../models/ticket';
import { TicketCreatedPublisher } from '../events/publishers/ticket-created-publisher';
import { natsWrapper } from '../nats-wrapper';

const router = express.Router();
const validPrice = (value: unknown) => { const amount = Number(value); return Number.isFinite(amount) && amount > 0 && amount <= 1000000 && Math.round(amount * 100) === amount * 100; };

router.post('/api/tickets', requireAuth, [
  body('title').isString().trim().isLength({ min: 3, max: 80 }).withMessage('Title must be between 3 and 80 characters'),
  body('price').isFloat({ gt: 0, max: 1000000 }).custom(validPrice).withMessage('Price must be a valid amount with at most two decimal places'),
], validateRequest, async (req: Request, res: Response) => {
  const { title, price } = req.body;
  const ticket = Ticket.build({ title, price: Number(price), userId: req.currentUser!.id });
  await ticket.save();
  await new TicketCreatedPublisher(natsWrapper.client).publish({
    id: ticket.id!, title: ticket.title, price: ticket.price, userId: ticket.userId,
  });
  res.status(201).send(ticket);
});

export { router as createTicketRouter };
