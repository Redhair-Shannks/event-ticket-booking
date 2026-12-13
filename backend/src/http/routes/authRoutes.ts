import { Router, type RequestHandler } from 'express';
import type { AuthService } from '../../services/AuthService.js';
import { currentUser } from '../authentication.js';
import { presentAuthResult, presentUser } from '../presenters.js';
import { loginSchema, registerSchema } from '../schemas/authSchemas.js';
import { parseInput } from '../validation.js';

export function authRoutes(auth: AuthService, requireAuth: RequestHandler): Router {
  const router = Router();

  router.post('/register', async (req, res) => {
    const input = parseInput(registerSchema, req.body);
    res.status(201).json(presentAuthResult(await auth.register(input)));
  });

  router.post('/login', async (req, res) => {
    const input = parseInput(loginSchema, req.body);
    res.json(presentAuthResult(await auth.login(input)));
  });

  router.get('/me', requireAuth, (req, res) => {
    res.json({ user: presentUser(currentUser(req)) });
  });

  return router;
}
