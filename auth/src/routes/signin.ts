import express, { Request, Response } from 'express';
import { body } from 'express-validator';
import jwt from 'jsonwebtoken';
import { validateRequest, BadRequestError } from '@som-tickets/common';
import { Password } from '../services/password';
import { User } from '../models/user';
import { authRateLimit } from '../middleware/auth-rate-limit';

const router = express.Router();

router.post('/api/users/signin', authRateLimit, [
  body('email').isEmail().normalizeEmail().withMessage('Email must be valid'),
  body('password').notEmpty().withMessage('You must supply a password'),
], validateRequest, async (req: Request, res: Response) => {
  const { email, password } = req.body;
  const existingUser = await User.findOne({ email });
  if (!existingUser) throw new BadRequestError('Invalid credentials.');
  const passwordsMatched = await Password.compare(existingUser.password, password);
  if (!passwordsMatched) throw new BadRequestError('Invalid credentials.');
  const userJwt = jwt.sign({ id: existingUser.id, email: existingUser.email }, process.env.JWT_KEY!, { expiresIn: '1h' });
  req.session = { jwt: userJwt };
  res.status(200).send(existingUser);
});

export { router as signinRouter };
