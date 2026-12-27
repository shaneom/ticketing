import express, { Request, Response } from 'express';
import { body } from 'express-validator';
import jwt from 'jsonwebtoken';
import { validateRequest, BadRequestError } from '@som-tickets/common';
import { User } from '../models/user';
import { authRateLimit } from '../middleware/auth-rate-limit';

const router = express.Router();

router.post('/api/users/signup', authRateLimit, [
  body('email').isEmail().normalizeEmail().withMessage('Email must be valid'),
  body('password').isLength({ min: 8, max: 128 }).withMessage('Password must be between 8 and 128 characters'),
], validateRequest, async (req: Request, res: Response) => {
  const { email, password } = req.body;
  const existingUser = await User.findOne({ email });
  if (existingUser) throw new BadRequestError('Email in use');
  const user = User.build({ email, password });
  await user.save();
  const userJwt = jwt.sign({ id: user.id, email: user.email }, process.env.JWT_KEY!, { expiresIn: '1h' });
  req.session = { jwt: userJwt };
  res.status(201).send(user);
});

export { router as signupRouter };
